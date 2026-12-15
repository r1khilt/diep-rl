import {clock} from '../../kittiwake/clock.js'
import {fan} from '../../prismarc/fan.js'
import {z} from '../../builds.js'
import {flight} from '../../ballast/index.js'
import {response} from './response.js'
import {groupAt} from '../../phase/lock.js'
const clip=(x,r=1)=>Math.max(-r,Math.min(r,x))
export function azimuth(base,side,{gain=1,lead=.5,spin=0,push=0,range=280,level=2,start=90,spread=0,prior=8}={},log){
 const timer=clock(),detect=fan(),fit=response(13,prior),edge=side*z/2
 let body,out,last,off=false,mirror=false,changes=0,damage=-Infinity,hp=1,hand=1
 const act=f=>{
  if(!f?.alive)return base(f)
  if(last===f.tick)return out
  if(last!==undefined&&last+1!==f.tick)off=true
  last=f.tick
  const a=out=base(f)
  if(off)return a
  const s=timer.observe(f),{t,x,y,ux,uy}=s
  const finish=b=>out=timer.remember(s,b)
  if(hp-f.healthFraction>.005)damage=t
  hp=f.healthFraction
  mirror||=detect(f)
  const q=f.entities.find(b=>b.color===15&&!b.self&&b.sides===1&&b.radius===34)
  if(!q)return finish(a)
  const X=x+q.x,Y=y+q.y,h=t-body?.t,r=h===1?.5:0
  const u=r?r*body.u+(1-r)*(X-body.X):0,v=r?r*body.v+(1-r)*(Y-body.Y):0
  const U=r?.9*body.U+.1*u:u,V=r?.9*body.V+.1*v:v
  body={X,Y,u,v,U,V,t}
  fit.see(t,X,Y)
  const d=Math.hypot(q.x,q.y)
  if(d<80||!r||!a.fire)return finish(a)
  const nx=q.x/d,ny=q.y/d,vel=(nx*v-ny*u)/5,lateral=(nx*uy-ny*ux)/5,trend=(nx*V-ny*U)/5
  const radial=(nx*u+ny*v)/5,wall=clip((X-clip(X,edge-120))/120)*ny-clip((Y-clip(Y,edge-120))/120)*nx
  const horizon=Math.round(1+flight(d,level)),scale=horizon*5
  const angle=Math.atan2(a.aimY*540,a.aimX*960),theta=Math.atan2(q.y,q.x)
  const g=groupAt(s.c,t,{})
  const direction=Math.sign(Math.sin(angle-theta))||1
  const offset=g*Math.PI/12
  const aim=angle-direction*offset
  const baseError=clip(d*Math.sin(aim-theta)/scale)
  const features=[1,vel,lateral,trend,vel-trend,vel*radial,lateral*radial,wall,Math.sign(vel),vel*clip(d/650),radial,baseError,Math.sign(lateral)]
  const yhat=fit.predict({x:X,y:Y,nx,ny,scale,end:t+horizon,z:features,base:lead*vel})
  if(!mirror||t<start||s.c.points<4)return finish(a)
  const value=clip(lead*vel+gain*(clip(yhat,1.2)-lead*vel),1.1)
  if(spin)hand=Math.floor(t/Math.abs(spin))%2?1:-1
  const predicted=theta+Math.atan2(value*scale-5*lateral,d+clip(radial)*scale*.5)+spread*hand/d
  const target=predicted+offset*(spin?hand:direction)
  let b={...a,aimX:.55*Math.cos(target),aimY:.55*960/540*Math.sin(target)}
  if(push&&t-damage>28&&hp>.5){
    const force=push*clip((d-range)/140)
    const dx=a.dx+force*nx,dy=a.dy+force*ny,lim=.383*Math.hypot(dx,dy)
    b.dx=Math.abs(dx)>lim?Math.sign(dx):0;b.dy=Math.abs(dy)>lim?Math.sign(dy):0
  }
  if(log)log({t,d,hp,vel,lateral,radial,g,baseError,value,a,b})
  changes++
  return finish(b)
 }
 act.usage=()=>changes
 act.stats=fit.stats
 return act
}
