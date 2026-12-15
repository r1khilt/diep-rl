// Apply a flight-time correction to the last aim of a frozen Spread Shot
// pilot. Retain the pilot's chosen fan angle. Project only the *additional*
// distance the target can cover during the slower flight.
import {z,build} from '../builds.js'
const clamp=(x,t)=>Math.max(-t,Math.min(t,x))
export function flight(range,level){
  const speed=(20+3*level)*z,extra=295*z
  const d=Math.max(0,range-53)
  // Invert v*t + extra*(1-0.9^t), ignoring scatter in the observed view.
  let h=d/speed
  for(let i=0;i<4;i++){
    const drag=.9**h
    h=Math.max(0,h-(speed*h+extra*(1-drag)-d)/(speed-extra*drag*Math.log(.9)))
  }
  return Math.min(75,h)
}
export function createBallast(weights,side,create){
  const {build:b,ballast:{pilot,lead=0,close=0,range=265,turn=0}}=weights
  if(b.tank!==42||pilot.build.tank!==42||pilot.ballast||b.stats.slice(1,4).some(v=>v!==7))
    throw Error('Invalid Ballast controller')
  build(b.tank,b.stats)
  if(![lead,close,range,turn].every(Number.isFinite))throw Error('Invalid Ballast coefficients')
  const base=create(pilot,side),level=b.stats[4],edge=side*z/2
  if((!lead||level===7)&&!close&&!turn)return base
  let last,out,target
  return f=>{
    if(!f?.alive)return base(f)
    if(f.tick===last)return out
    last=f.tick
    const a=base(f)
    const q=f.entities.find(o=>!o.self&&o.color===15&&o.sides===1&&o.radius===34)
    if(!q||!a.fire)return out=a
    const x=f.gridX+q.x,y=f.gridY+q.y,t=f.tick,dt=t-target?.t
    const known=dt>0&&dt<=10
    const vx=known?.33*target.vx+.67*(x-target.x)/dt:0
    const vy=known?.33*target.vy+.67*(y-target.y)/dt:0
    target={x,y,vx,vy,t}
    const d=Math.hypot(q.x,q.y)
    if(d<40)return out=a
    const nx=q.x/d,ny=q.y/d
    out=a
    if(known&&lead&&level<7){
      const h=flight(d,7),extra=flight(d,level)-h
      const dx=clamp(x+vx*(h+extra),edge)-clamp(x+vx*h,edge)
      const dy=clamp(y+vy*(h+extra),edge)-clamp(y+vy*h,edge)
      const angle=Math.atan2(a.aimY*540,a.aimX*960)
        +clamp(lead*Math.atan2(nx*dy-ny*dx,d+nx*dx+ny*dy),.36)
      out={...a,aimX:.55*Math.cos(angle),aimY:.55*960/540*Math.sin(angle)}
    }
    if(close||turn){
      const push=close*clamp((d-range)/145,1)
      const slide=turn*Math.sign(nx*a.dy-ny*a.dx||1)
      const dx=a.dx+push*nx-slide*ny,dy=a.dy+push*ny+slide*nx
      const limit=.407*Math.hypot(dx,dy)
      out={...out,dx:Math.abs(dx)>limit?Math.sign(dx):0,dy:Math.abs(dy)>limit?Math.sign(dy):0}
    }
    return out
  }
}
