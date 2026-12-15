import {tracker} from './tracker.js'
import {clock} from '../../kittiwake/clock.js'
import {groupAt} from '../../phase/lock.js'
import {flight} from '../../ballast/index.js'
const clip=(x,r=1)=>Math.max(-r,Math.min(r,x))
// Factor the enemy minion positions into steering. Don’t use the other
// player's status or identity. Angular offsets come from observed launches.
export function box(base,params){
 const {turn=0,drive=0,pull=0,guard=0,lead=.65,reverse=0,range=300,trust=1}=params
 const sense=tracker(),timer=clock()
 let last,out,count=0,hand
 const act=f=>{
  if(!f?.alive)return base(f)
  if(last===f.tick)return out
  last=f.tick
  const a=out=base(f),s=sense(f),q=timer.observe(f)
  const done=b=>out=timer.remember(q,b)
  if(s?.family!=='factory'||!a.fire)return done(a)
  const {nx,ny,d,x,y,ux,uy,t}=s
  hand??=Math.sign(nx*a.dy-ny*a.dx)||1
  let best=-Infinity,target,rx=0,ry=0
  for(const p of s.shots){
   if(p.sides!==1||p.r!==17)continue
   const X=p.x-x,Y=p.y-y,r=Math.max(1,Math.hypot(X,Y))
   const close=((ux-p.u)*X+(uy-p.v)*Y)/r
   const score=guard-r+6*close
   if(score>best){target={X,Y,r,p};best=score}
   const danger=clip((235-r+8*close)/130)
   if(danger>0){rx-=danger*X/r;ry-=danger*Y/r}
  }
  let b=a
  if(drive||turn||pull){
   const cross=turn*hand*(reverse&&Math.floor(t/reverse)%2?-1:1)
   const forward=drive*clip((d-range)/140)
   const U=nx*forward-ny*cross+rx*pull+trust*a.dx,V=ny*forward+nx*cross+ry*pull+trust*a.dy
   const lim=.383*Math.hypot(U,V)
   const dx=Math.abs(U)>lim?Math.sign(U):0,dy=Math.abs(V)>lim?Math.sign(V):0
   if(dx!==a.dx||dy!==a.dy)b={...a,dx,dy}
  }
  if(target&&guard>0&&best>0&&q.c.points>=3){
    const {X,Y,r,p}=target
    const delay=Math.max(1,Math.round(q.c.delay)-1),eta=delay+flight(r,7)*lead
    const theta=Math.atan2(Y+eta*p.v-delay*uy,X+eta*p.u-delay*ux)
    const sign=Math.sign(Math.sin(Math.atan2(a.aimY*540,a.aimX*960)-theta))||1
    const angle=theta+sign*groupAt(q.c,t,{})*Math.PI/12
    b={...b,aimX:.55*Math.cos(angle),aimY:.55*960/540*Math.sin(angle)}
  }
  if(b!==a)count++
  return done(b)
 }
 act.usage=()=>count
 return act
}
