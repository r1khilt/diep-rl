import {watch,aim,defaults} from '../bastion/index.js'
import {z} from '../builds.js'
const dirs=Array.from({length:8},(_,i)=>{
  const a=i*Math.PI/4,x=Math.cos(a),y=Math.sin(a)
  return {x,y,dx:Math.round(x)||0,dy:Math.round(y)||0}
})
// Score an inertial coast into each of eight courses. Project minions
// briefly, then discount their velocity as they can turn independently.
export function course(s,p,base,edge,prev){
  let best=-Infinity,pick
  const units=s.units.map(q=>[q.x+9*q.u,q.y+9*q.v])
  for(const d of dirs){
    const x=s.x+7*s.u+87*d.x,y=s.y+7*s.v+87*d.y
    const ax=s.a+12*s.vx-x,ay=s.b+12*s.vy-y,r=Math.max(1,Math.hypot(ax,ay))
    let value=p.trust*(base.dx*d.x+base.dy*d.y)-Math.abs(r-p.range)/90
    value-=Math.max(0,Math.max(Math.abs(x),Math.abs(y))+60-edge)/30
    if(prev)value+=.16*(prev.x*d.x+prev.y*d.y)
    for(const [u,v] of units){
      const a=u-x,b=v-y,h=(a*ax+b*ay)/r,l=(a*ay-b*ax)/r
      value-=p.risk/(1+(a*a+b*b)/13500)
      if(h>0&&h<r)value-=p.screen/(1+l*l/1600)
    }
    if(value>best){best=value;pick=d}
  }
  return pick
}
export function createHarrier({harrier},side,pilot){
  const edge=side*z/2,observe=watch(),mode={...defaults,lead:.65,extra:.6}
  let prev,last,action
  return f=>{
    if(!f?.alive)return pilot(f)
    if(f.tick===last)return action
    last=f.tick
    const s=observe(f)
    action=pilot(f)
    if(!s||s.age>8||s.sync.broken||!action.fire)return action
    const p=s.sync.step===2?harrier.slow:harrier.fast
    if(!p)return action
    const {dx,dy}=prev=course(s,p,action,edge,prev)
    action={...action,dx,dy}
    if(s.sync.active&&p.focus!=null){
      const angle=aim(s,{...mode,focus:p.focus},edge)
      action.aimX=.55*Math.cos(angle)
      action.aimY=.55*960/540*Math.sin(angle)
    }
    return action
  }
}
