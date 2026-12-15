import {z,accel} from '../builds.js'
import {coast} from './intercept.js'
const norm=Math.hypot
const clip=(x,r=1)=>Math.max(-r,Math.min(r,x))
const dirs=Array.from({length:8},(_,i)=>{
 const dx=Math.round(Math.cos(i*Math.PI/4))||0,dy=Math.round(Math.sin(i*Math.PI/4))||0,r=norm(dx,dy)
 return {dx,dy,x:dx/r,y:dy/r}
})
export const defaults={range:600,protect:1.5,bait:2,orbit:1,wall:2,avoid:5,trust:.8,lead:22,run:26,duration:220,turn:2,stride:4,stick:.7,blind:1,weight:3}
export function planner(build,side,opts){
 const edge=side*z/2,rate=10*accel(build.stats[0])
 const p={...defaults,...opts}
 let next=-1,prior,prev,delay=2
 return (s,a)=>{
  const {x,y,u,v,t,nx,ny,vx,vy,team}=s
  if(prev!==undefined&&t-prev>1)delay=4
  prev=t
  if(t<(p.start??0)||t>p.duration||s.age>18)return a
  if(t<next&&prior)return {...a,dx:prior.dx,dy:prior.dy}
  next=t+p.stride
  const phases=[delay+5,delay+11,delay+17,p.lead+5,p.lead+14,p.lead+p.run]
  const steps=phases.map(h=>{
   const d=coast(h),m=h-delay-coast(h-delay),r=Math.max(0,h-p.lead-delay),last=r-coast(r)
   const rounds=[]
   for(const q of s.rounds){
    if(!q.known)continue
    const cruise=Math.min(1.1,16/norm(q.u,q.v)),g=d+(h-d)*cruise
    const A=q.x+q.u*g-x-u*d,B=q.y+q.v*g-y-v*d
    if(A*A+B*B<(rate*m+108)**2)rounds.push({A,B,w:q.r===13?1:.67})
   }
   const escort=team.map(q=>({x:q.x+q.u*(d+.38*(h-d)),y:q.y+q.v*(d+.38*(h-d))}))
   return {h,d,first:rate*(m-last),second:rate*last,rounds,escort}
  })
  let best=-Infinity
  const origin=prior
  for(const [i,b] of dirs.entries()){
   const initial=p.trust*(a.dx*b.x+a.dy*b.y)+p.stick*(origin?origin.x*b.x+origin.y*b.y:0)
   for(const k of [0,p.turn,-p.turn]){
    const c=dirs[(i+k+8)%8]
    let value=initial
    for(const step of steps){
     const {h,d,first,second,rounds,escort}=step
     const m=first*b.x+second*c.x,n=first*b.y+second*c.y
     const X=x+u*d+m,Y=y+v*d+n
     const clearance=edge-Math.max(Math.abs(X),Math.abs(Y))
     value-=p.wall*Math.max(0,78-clearance)/70
     for(const {A,B,w} of rounds){
      const r=(A-m)**2+(B-n)**2
      value-=p.avoid*w*(1-h/85)/(1+(r/2400)**2)
     }
     if(h<17)continue
     // Project a pursuer turning from observed motion toward the
     // candidate path. Prefer separation perpendicular to its approach.
     const ex=s.a+vx*d,ey=s.b+vy*d,L=norm(X-ex,Y-ey)||1
     const advance=Math.min(L*.85,(h-d)*5.9)
     const tx=clip(ex+(X-ex)*advance/L,edge),ty=clip(ey+(Y-ey)*advance/L,edge)
     const D=norm(X-tx,Y-ty)||1
     const off=Math.max(Math.abs(X-tx)-955,Math.abs(Y-ty)-540)
     value+=p.blind*clip(off/90)
     value-=p.weight*Math.abs(D-p.range)/420
     value+=p.orbit*Math.abs((Y-ty)*c.x-(X-tx)*c.y)/D
     let cover=0,close=0
     for(const q of escort){
      const ox=q.x-X,oy=q.y-Y
      const along=(ox*(tx-X)+oy*(ty-Y))/D
      const across=(oy*(tx-X)-ox*(ty-Y))/D
      if(along>0&&along<D)cover=Math.max(cover,1/(1+across*across/6500))
      close=Math.max(close,1/(1+((q.x-tx)**2+(q.y-ty)**2)/38000))
     }
     value+=p.protect*cover+p.bait*close
    }
    if(value>best){best=value;prior=b}
   }
  }
  return {...a,dx:prior.dx,dy:prior.dy}
 }
}
