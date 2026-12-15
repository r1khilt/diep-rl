import {geometry,encode} from '../intercept/index.js'
import {camera} from '../parallax/index.js'
import {calibrator} from '../phase/lock.js'
import {field} from '../breakwater/field.js'
import {paths} from '../breakwater/plan.js'
import {rhythm} from '../breakwater/fan.js'
import {defaults} from '../breakwater/index.js'
import {z,accel} from '../builds.js'
import {sequence,plan} from '../orbitals/index.js'
import {compile,treatment} from '../orbitals/network.js'
import {compile as original,bins,mid,clip} from '../intercept/network.js'

// Power posterior. Overlapping flight windows make labels correlated.
export function posterior(rate=.20){
  let weights=[1/3,1/3,1/3],last,updates=0
  const queue=[]
  function observe(s){
    if(!s||s.t!==last+1)queue.length=0
    last=s?.t
    if(!s)return
    for(let i=queue.length-1;i>=0;i--){
      const q=queue[i]
      if(q.at!==s.t)continue
      queue.splice(i,1)
      const offset=q.cos*(s.y+s.ry-q.y)-q.sin*(s.x+s.rx-q.x)
      const bin=mid+clip(Math.round(offset/q.scale),mid)
      const next=weights.map((w,j)=>w*Math.max(1e-8,q.probs[j][bin])**rate)
      const sum=next.reduce((a,b)=>a+b)
      weights=next.map(v=>.97*v/sum+.03/3)
      updates++
    }
  }
  function push(s,g,probs){
    queue.push({at:s.t+g.h,x:s.x+s.ux+g.x,y:s.y+s.uy+g.y,
      cos:Math.cos(g.line),sin:Math.sin(g.line),scale:g.scale,probs:probs.map(p=>p.slice())})
  }
  function mix([a,b,c]){
    const p=new Float64Array(bins)
    for(let i=0;i<bins;i++)p[i]=weights[0]*a[i]+weights[1]*b[i]+weights[2]*c[i]
    return p
  }
  return {observe,push,mix,sample:()=>({weights:weights.slice(),updates})}
}

const speed=10*accel(0),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
export function createPosterior({build,breakwater,intercept,orbitals,posterior:p},side,base){
  if(build.tank!==42||breakwater.future!==0||!['adaptive','fixed'].includes(p.mode))throw Error('Invalid posterior')
  const pool=posterior(p.mode==='fixed'?0:.20)
  const net=compile(orbitals.model),prior=original(intercept.net),medium=original(p.medium)
  const edge=side*z/2,read=camera(side),clock=calibrator(),bank=field(),pulse=rhythm(),seq=sequence()
  const params={...defaults,...breakwater,tie:intercept.tie??.025}
  const history=new Array(32)
  let first,last,action
  const act=f=>{
    if(!f?.alive)return base(f)
    if(f.tick===last)return action
    last=f.tick
    const t=f.tick-(first??=f.tick),a=base(f),s=read(f,t)?.s
    const own=f.entities.filter(o=>!o.self&&o.color===2&&o.sides===1&&(o.radius===10||o.radius===14)&&o.x**2+o.y**2<73**2)
    const lock=clock.observe(t,own)
    pool.observe(s)
    if(!s){history.fill(undefined);seq.reset();return action=a}
    history[t&31]={x:s.x+s.rx,y:s.y+s.ry,t,vx:s.vx,vy:s.vy}
    const timing=pulse(f,s)
    const slot=(t+2+lock.period-lock.offset)%lock.period
    const g=lock.times.indexOf(slot)
    const active=g>=0&&a.fire&&t>=64&&s.d>=145&&s.d<=900&&lock.points>=4&&!lock.jitter&&!lock.half
    const rows=bank.project(f,s,timing,params,!active)
    if(!active)return action=a
    const geo=geometry(s,g,a)
    const near=paths(s,rows.foes,false,params,speed,edge)
    const core=encode(s,history,geo,edge,rows)
    const x=core.concat(seq.observe(s,geo,lock,near.pressure))
    const a0=prior(core),a1=medium(core),conditional=net(x,a0)
    const forecasts=v=>[a0,a1,conditional(v)]
    const angle=plan(s,geo,v=>pool.mix(forecasts(v)),rows.foes,params)
    pool.push(s,geo,forecasts(treatment(geo,angle)))
    seq.commit(s,geo,angle)
    if(angle===geo.base)return action=a
    const target=wrap(geo.line+geo.tilt+angle)
    return action={...a,aimX:.55*Math.cos(target),aimY:.55*960/540*Math.sin(target)}
  }
  act.sample=pool.sample
  return act
}
