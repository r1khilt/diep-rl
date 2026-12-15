import {robust} from '../../sextile/robust.js'
import {z} from '../../builds.js'
const clip=(v,m=1)=>Math.min(m,Math.max(-m,v))
export function wake(p,side){
  const steer=robust({margin:23,stick:.23,prior:.9,horizon:30,cruise:19},side)
  const edge=side*z/2
  let last,dir
  return (s,a)=>{
    const {x,y,row,t,body}=s
    let best=-1,aim
    for(const q of row){
      if(q.r!==18||q.count<2)continue
      const d=Math.hypot(q.x-x,q.y-y),speed=Math.hypot(q.u,q.v)
      const inbound=(x-q.x)*q.u+(y-q.y)*q.v
      if(speed<7||speed>46||d<150||inbound<.7*d*speed)continue
      const dx=-q.u/speed,dy=-q.v/speed
      const value=d-16*q.count
      if(value>best){
        best=value
        const r=Math.max(90,p.reach-d)
        aim={x:q.x+dx*r,y:q.y+dy*r}
      }
    }
    if(aim){
      dir=aim
      last=t
    }
    if(body&&t-body.t<=p.stale)return a
    let action=a
    if(dir&&t-last<=p.memory){
      const dx=clip(dir.x,edge)-x,dy=clip(dir.y,edge)-y
      const d=Math.max(1,Math.hypot(dx,dy)),nx=dx/d,ny=dy/d
      const turn=(Math.floor(t/46)%2?1:-1)*p.sweep
      const X=nx-ny*turn+p.trust*a.dx,Y=ny+nx*turn+p.trust*a.dy
      action={...a,dx:Math.abs(X)>.414*Math.abs(Y)?Math.sign(X):0,
        dy:Math.abs(Y)>.414*Math.abs(X)?Math.sign(Y):0}
      if(p.aim)Object.assign(action,{aimX:.55*nx,aimY:.55*960/540*ny,fire:true})
    }
    return p.safe?steer(s,action):action
  }
}
