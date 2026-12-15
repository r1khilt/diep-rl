import {camera} from '../parallax/index.js'
import {calibrator} from '../phase/lock.js'
import {field} from '../breakwater/field.js'
import {paths} from '../breakwater/plan.js'
import {rhythm} from '../breakwater/fan.js'
import {defaults} from '../breakwater/index.js'
import {z,accel} from '../builds.js'
import {geometry,encode,utility} from '../intercept/index.js'
import {clip,mid,compile as prior} from '../intercept/network.js'
import {sequence,plan} from '../orbitals/index.js'
import {compile as refine,treatment} from '../orbitals/network.js'
import {compile} from './network.js'

export const names=['Intercept','Orbitals','NoAction']
export const window=48,delay=24
const speed=10*accel(0),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))

// All three options see the same observed prefix and the same history of
// executed releases. Orient signed features relative to the first tilt.
export function context(s,geo,core,near,forecast,angles){
  const [base,respond,blind]=angles
  const right=treatment(geo,respond),flat=treatment(geo,blind)
  const sign=Math.sign(right||flat||core[5]||core[7])||1
  const neutral=forecast(0),p=forecast(right)
  const expected=probs=>probs.reduce((v,x,i)=>v+x*(i-mid)*geo.scale,0)
  const mean=expected(neutral)
  const spread=Math.sqrt(neutral.reduce((v,x,i)=>v+x*((i-mid)*geo.scale-mean)**2,0))
  const entropy=-neutral.reduce((v,x)=>v+x*Math.log(Math.max(1e-9,x)),0)
  const x=[(s.d-500)/240,geo.g/5,core[3]/60,core[4]/60,sign*core[5]/60,
    core[6]/60,sign*core[7]/60,sign*core[17]/60,near.pressure,core[22]/60,
    core[24]/60,sign*core[23]/60,sign*Math.sin(base)*geo.r/70,
    sign*right,sign*flat,sign*mean/60,spread/65,(entropy-2)*2,
    sign*(expected(p)-mean)/12,utility(geo,neutral,base),
    utility(geo,p,respond)-utility(geo,neutral,base),
    utility(geo,neutral,blind)-utility(geo,neutral,base)]
  return {sign,x:x.map(v=>Math.round(clip(v,2)*128)/128)}
}

export function response(s,sign){
  const inertial=9*(1-.9**delay)
  const x=s.x+s.rx+s.vx*inertial,y=s.y+s.ry+s.vy*inertial
  return next=>sign*(s.nx*(next.y+next.ry-y)-s.ny*(next.x+next.rx-x))
}

export function createCascade({build,intercept,breakwater,cascade:p},side,base){
  if(build.tank!==42||intercept?.mode!=='learned'||breakwater?.future!==0)throw Error('Expected Intercept')
  const record=p.start!==undefined
  if(record&&(!Number.isInteger(p.start)||p.start<64||!names[p.fixed]||p.model||!p.collect))throw Error('Invalid rollout')
  if(!p.model&&!names[p.fixed])throw Error('Missing Cascade policy')
  const decide=p.model?compile(p.model):null,predict=prior(intercept.net),net=refine(p.refiner)
  const edge=side*z/2,read=camera(side),clock=calibrator(),bank=field(),pulse=rhythm(),seq=sequence()
  const params={...defaults,...breakwater,tie:intercept.tie??.025},history=new Array(32)
  const stats={frames:0,active:0,changed:0,picks:[0,0,0],first:null,lastChange:null,reaction:null}
  let first,last,action,at,id,track
  const act=f=>{
    if(!f?.alive)return base(f)
    if(f.tick===last)return action
    last=f.tick
    const t=f.tick-(first??=f.tick),a=base(f)
    stats.frames++
    // Rollouts use a common frozen continuation forever after one window.
    if(record&&((at!==undefined&&t>=at+window)||(at===undefined&&t>=p.start+64)))return action=a
    const s=read(f,t)?.s
    const own=f.entities.filter(o=>!o.self&&o.color===2&&o.sides===1&&(o.radius===10||o.radius===14)&&o.x**2+o.y**2<73**2)
    const lock=clock.observe(t,own)
    if(!s){history.fill(undefined);seq.reset();track=null;return action=a}
    if(track&&t===at+delay){stats.reaction=track(s);track=null}
    history[t&31]={x:s.x+s.rx,y:s.y+s.ry,t,vx:s.vx,vy:s.vy}
    const timing=pulse(f,s),slot=(t+2+lock.period-lock.offset)%lock.period
    const g=lock.times.indexOf(slot)
    const active=g>=0&&a.fire&&t>=64&&s.d>=145&&s.d<=900&&lock.points>=4&&!lock.jitter&&!lock.half
    const rows=bank.project(f,s,timing,params,!active)
    if(!active)return action=a
    stats.active++
    const geo=geometry(s,g,a)
    const commit=angle=>{
      seq.commit(s,geo,angle)
      if(angle===geo.base)return a
      const target=wrap(geo.line+geo.tilt+angle)
      stats.changed++
      stats.lastChange=t
      return {...a,aimX:.55*Math.cos(target),aimY:.55*960/540*Math.sin(target)}
    }
    if(t<(p.start??64))return action=commit(geo.base)
    const gate=at===undefined||t-at>=window
    if(!gate&&!id)return action=commit(geo.base)
    const near=paths(s,rows.foes,false,params,speed,edge)
    const core=encode(s,history,geo,edge,rows)
    const x=core.concat(seq.observe(s,geo,lock,near.pressure))
    const forecast=net(x,predict(core))
    const choose=k=>{
      if(!k)return geo.base
      const marginal=k===2?forecast(0):null
      return plan(s,geo,marginal?()=>marginal:forecast,rows.foes,params)
    }
    if(gate){
      const angles=[geo.base,choose(1),choose(2)]
      const q=context(s,geo,core,near,forecast,angles)
      if(p.collect&&!stats.first)stats.first={t,...q}
      if(record)track=response(s,q.sign)
      at=t
      id=decide?decide(q.x).id:p.fixed
      stats.picks[id]++
      return action=commit(angles[id])
    }
    return action=commit(choose(id))
  }
  if(p.collect)act.sample=()=>stats
  return act
}
