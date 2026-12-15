// Independent ablations of the frozen controller. No production hooks.
import {camera} from '../parallax/index.js'
import {calibrator} from '../phase/lock.js'
import {z,accel} from '../builds.js'
import {field} from '../breakwater/field.js'
import {rhythm} from '../breakwater/fan.js'
import {paths} from '../breakwater/plan.js'
import {defaults} from '../breakwater/index.js'
import {bins,mid} from './network.js'
import {choose,geometry} from './index.js'

const point=Float64Array.from({length:bins},(_,i)=>Number(i===mid))
const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x))
export function linear(s,geo){
  // Keep the same flight-time estimate and wing orientation. Extrapolate
  // the observed Cartesian velocity to impact with no drag or learned turn.
  const x=s.rx+geo.h*s.vx-s.ux,y=s.ry+geo.h*s.vy-s.uy
  const line=Math.atan2(y,x)
  return {...geo,x,y,r:Math.hypot(x,y),line,base:wrap(geo.line+geo.base-line)}
}
export function baseline(pilot,side,base,kind){
  if(!['Linear','Protected','Coast'].includes(kind))throw Error('Unknown lead ablation')
  const track=camera(side),clock=calibrator(),bank=field(),pulse=rhythm(),edge=side*z/2
  const params={...defaults,...pilot.breakwater,tie:.025}
  let first,last,action
  return f=>{
    if(!f?.alive)return base(f)
    if(last===f.tick)return action
    last=f.tick
    const t=f.tick-(first??=f.tick),a=base(f),s=track(f,t)?.s
    const own=f.entities.filter(o=>!o.self&&o.color===2&&o.sides===1&&(o.radius===10||o.radius===14)&&o.x**2+o.y**2<73**2)
    const lock=clock.observe(t,own)
    if(!s)return action=a
    const timing=pulse(f,s),slot=(t+2+lock.period-lock.offset)%lock.period
    const g=lock.times.indexOf(slot)
    const active=g>=0&&a.fire&&t>=64&&s.d>=145&&s.d<=900&&lock.points>=4&&!lock.jitter&&!lock.half
    const rows=bank.project(f,s,timing,params,!active)
    if(!active)return action=a
    const original=geometry(s,g,a)
    const geo=kind==='Coast'?original:linear(s,original)
    let angle=0
    if(kind!=='Linear'){
      paths(s,rows.foes,false,params,10*accel(0),edge)
      angle=choose(s,geo,point,rows.foes,params)
      if(angle===geo.base)return action=a
    }
    const target=geo.line+geo.tilt+angle
    return action={...a,aimX:.55*Math.cos(target),aimY:.55*960/540*Math.sin(target)}
  }
}
