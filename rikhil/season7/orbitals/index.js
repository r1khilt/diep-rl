import {rng} from '../../sim/engine.js'
import {camera} from '../parallax/index.js'
import {calibrator} from '../phase/lock.js'
import {field} from '../breakwater/field.js'
import {paths} from '../breakwater/plan.js'
import {H,travel,muzzle,rhythm} from '../breakwater/fan.js'
import {defaults} from '../breakwater/index.js'
import {z,accel} from '../builds.js'
import {geometry,encode,utility,recorder} from '../intercept/index.js'
import {quantize,clip,compile as original} from '../intercept/network.js'
import {compile,treatment} from './network.js'

const speed=10*accel(0),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const offsets=[0,-10,10,-20,20,-30,30,-44,44,-60,60,-80,80]

// History of actual launch decisions. Each record uses the instantaneous
// line-of-sight frame. Opponent motion is measured in delivered camera pixels.
export function sequence(){
  const previous=[]
  function observe(s,geo,lock,pressure){
    const {nx,ny,ux,uy,vx,vy}=s
    const u=nx*vx+ny*vy,v=nx*vy-ny*vx
    const a=Math.sin(geo.base)*geo.r/72
    const out=[Math.abs(a),a,pressure,Math.sign(geo.tilt)*geo.g/5,
      lock.period-16,(nx*uy-ny*ux)/6,Math.min(1,previous.length/10),v/6]
    for(const lag of [1,4,9]){
      const q=previous.at(-lag)
      if(q)out.push(Math.abs(q.offset),q.offset,(u-q.u)/6,(v-q.v)/6)
      else out.push(0,0,0,0)
    }
    return out.map(quantize)
  }
  function commit(s,geo,actual){
    const {nx,ny,vx,vy}=s
    previous.push({u:nx*vx+ny*vy,v:nx*vy-ny*vx,offset:Math.sin(actual)*geo.r/72})
    if(previous.length>9)previous.shift()
  }
  return {observe,commit,reset:()=>{previous.length=0}}
}

// Same geometry, contacts, offsets and tie preference as Intercept. Only
// the distribution passed to the contact integral can vary across angles.
export function plan(s,geo,policy,foes,params,arc=travel){
  const {h,g,r,line,base}=geo
  const strength=g?.6:1,radius=g?10:14
  const paid=new Float64Array(foes.length)
  const score=angle=>{
    if(Math.abs(angle)>.59)return -1
    const u=Math.cos(line+angle),v=Math.sin(line+angle)
    let left=strength,save=0
    paid.fill(0)
    for(let k=2;k<=Math.min(h,H)&&left>0;k++){
      const d=muzzle[g]+arc[k-2]
      if(d>r-25)break
      const px=s.ux+u*d,py=s.uy+v*d
      for(let i=0;i<foes.length;i++){
        const q=foes[i]
        if(q.bank[k]<=paid[i]||(q.x[k]-px)**2+(q.y[k]-py)**2>(q.r+radius+2)**2)continue
        const cost=Math.min(left,q.bank[k]-paid[i],params.rate*strength*q.power)
        paid[i]+=cost;left-=cost;save+=cost*q.threat
      }
    }
    const p=policy(treatment(geo,angle))
    return utility(geo,p,angle)*(1-params.block*(1-left/strength))+params.protect*save/strength
  }
  let best=score(base)+params.tie,pick=base
  for(const offset of offsets){
    const angle=clip(offset/r,.32),value=score(angle)
    if(value>best){pick=angle;best=value}
  }
  return pick
}

export function perturb(geo,angle,delta){
  if(!delta)return angle
  const shift=Math.sin(angle)+delta/geo.r
  return Math.asin(clip(shift,Math.sin(.50)))
}
export function createOrbitals({build,breakwater,intercept,orbitals:p},side,base){
  if(build.tank!==42||intercept?.mode!=='learned'||breakwater?.future!==0)
    throw Error('Expected frozen Intercept')
  if(!p.record&&!p.model)throw Error('Missing Orbitals network')
  const net=p.model?compile(p.model):null,prior=original(intercept.net)
  const edge=side*z/2,read=camera(side),clock=calibrator(),bank=field(breakwater.refraction),pulse=rhythm(),seq=sequence()
  const params={...defaults,...breakwater,tie:intercept.tie??.025}
  const random=p.record&&p.explore!==undefined?rng(p.explore):null
  const log=p.record?recorder():null
  const stats={frames:0,active:0,changed:0,randomized:0}
  const history=new Array(32)
  let first,last,action
  const act=f=>{
    if(!f?.alive)return base(f)
    if(f.tick===last)return action
    last=f.tick
    const t=f.tick-(first??=f.tick),a=base(f),s=read(f,t)?.s
    const own=f.entities.filter(o=>!o.self&&o.color===2&&o.sides===1&&(o.radius===10||o.radius===14)&&o.x**2+o.y**2<73**2)
    const lock=clock.observe(t,own)
    stats.frames++
    log?.step(s)
    if(!s){history.fill(undefined);seq.reset();return action=a}
    history[t&31]={x:s.x+s.rx,y:s.y+s.ry,t,vx:s.vx,vy:s.vy}
    const timing=pulse(f,s)
    const slot=(t+2+lock.period-lock.offset)%lock.period
    const g=lock.times.indexOf(slot)
    const active=g>=0&&a.fire&&t>=64&&s.d>=145&&s.d<=900&&lock.points>=4&&!lock.jitter&&!lock.half
    const rows=bank.project(f,s,timing,params,!active)
    if(!active)return action=a
    stats.active++
    const geo=geometry(s,g,a,rows.arc)
    const near=paths(s,rows.foes,false,params,speed,edge)
    const core=encode(s,history,geo,edge,rows)
    const x=core.concat(seq.observe(s,geo,lock,near.pressure))
    let angle=geo.base
    if(net){
      const forecast=net(x,prior(core))
      const marginal=p.blind?forecast(0):null
      angle=plan(s,geo,marginal?()=>marginal:forecast,rows.foes,params,rows.arc)
    }
    const intended=treatment(geo,angle)
    const draw=random?Math.floor(random()*8):0
    const delta=[0,0,0,0,-64,-32,32,64][draw]
    if(delta){angle=perturb(geo,angle,delta);stats.randomized++}
    if(log)log.push(s,geo,{x,action:treatment(geo,angle),intended,delta})
    seq.commit(s,geo,angle)
    if(angle===geo.base)return action=a
    const target=wrap(geo.line+geo.tilt+angle)
    stats.changed++
    return action={...a,aimX:.55*Math.cos(target),aimY:.55*960/540*Math.sin(target)}
  }
  if(log||p.collect)act.sample=()=>log?{...stats,rows:log.rows}:stats
  return act
}
