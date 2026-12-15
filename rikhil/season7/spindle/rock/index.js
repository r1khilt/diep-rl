import {wake} from './wake.js'
import {survey} from '../../sextile/observe.js'
import {rocketLock} from '../../sextile/lock.js'
import {z} from '../../builds.js'
const clip=(v,b=1)=>Math.max(-b,Math.min(b,v))
const dirs=Array.from({length:8},(_,i)=>{
  const x=Math.cos(i*Math.PI/4),y=Math.sin(i*Math.PI/4)
  return {x,y,dx:Math.round(x)||0,dy:Math.round(y)||0}
})
// Move through a long lateral arc before the next launch. Reverse only
// when a wall or the observed crossing side makes continuing costly.
export function createArc(p,side,pilot){
  const track=survey(),lock=rocketLock(),edge=side*z/2
  const search=p.reach&&wake(p,side)
  let tick,out,hand=0,active=0
  const act=f=>{
    if(!f?.alive)return pilot(f)
    if(tick===f.tick)return out
    tick=f.tick
    const a=out=pilot(f),s=track(f)
    if(!lock(s))return a
    if(search){
      const action=search(s,a)
      if(action!==a)active++
      return out=action
    }
    if(!s.body||!a.fire||s.t-s.body.t>p.age)return a
    if(p.lag&&(!s.irregular||s.regular))return a
    const {x,y,u,v,body,row}=s
    const age=s.t-body.t
    const dx=clip(body.x+body.u*(Math.min(age,12)+p.lead),edge)-x
    const dy=clip(body.y+body.v*(Math.min(age,12)+p.lead),edge)-y
    const d=Math.max(1,Math.hypot(dx,dy)),nx=dx/d,ny=dy/d
    const tangent=nx*v-ny*u
    let soon=1e6,avoid=0
    for(const q of row){
      if(q.r!==18||q.count<2)continue
      const X=q.x-x,Y=q.y-y,A=q.u-u,B=q.v-v
      const time=-(X*A+Y*B)/(A*A+B*B+1)
      if(time<=0||time>=soon||time>35)continue
      const off=nx*(Y+time*B)-ny*(X+time*A)
      if(Math.abs(off)>160)continue
      soon=time
      avoid=-Math.sign(off)*(1-Math.abs(off)/160)
    }
    if(p.only&&soon>p.only)return a
    if(!hand)hand=Math.sign(tangent)||1
    const wall=nx*(y/edge)**5-ny*(x/edge)**5
    const steer=hand*p.stick+p.inertia*tangent/8-p.wall*wall+p.react*avoid
    hand=Math.sign(steer)||hand
    const drive=clip((d-p.gap)/130)
    const flank=hand*(p.arc+(soon<35?p.dodge:0))
    const mx=nx*drive-ny*flank+p.trust*a.dx
    const my=ny*drive+nx*flank+p.trust*a.dy
    let best=-Infinity,choice
    for(const q of dirs){
      const border=Math.max(Math.abs(x+9*u+92*q.x),Math.abs(y+9*v+92*q.y))+45-edge
      const value=mx*q.x+my*q.y-p.bound*Math.max(0,border)/80
      if(value>best){best=value;choice=q}
    }
    active++
    return out={...a,dx:choice.dx,dy:choice.dy}
  }
  act.usage=()=>active
  return act
}
