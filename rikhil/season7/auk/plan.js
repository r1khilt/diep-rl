import {accel,z} from '../builds.js'
import {drag} from './track.js'
const speed=10*accel(0),cruise=1.4*41*z
const cap=(x,m=1)=>Math.max(-m,Math.min(m,x))
const dirs=Array.from({length:9},(_,i)=>{
 const dx=i%3-1,dy=Math.floor(i/3)-1,d=Math.hypot(dx,dy)||1
 return {dx,dy,x:dx/d,y:dy/d}
})
const index=q=>q.dx+1+3*(1+q.dy)
const angle=a=>Math.atan2(a.aimY*540,a.aimX*960)

export const defaults={gap:128,drive:4,orbit:1.6,turn:25,spin:1,side:0,wall:1.5,trust:.35,
 stick:.3,margin:14,dodge:8,delay:5,lead:.64,extra:1,aim:0,memory:.7,horizon:26,
 drift:.85,prior:.35,track:12,life:84,bait:0,edge:.7,second:0,recover:true}
export function target(s,p){
 const age=s.body?s.t-s.body.t:Infinity
 const echo=s.origin&&s.t-s.origin.birth<p.life
 if(age<=p.track||!echo&&age<=34){
  const k=drag[age]
  return {x:cap(s.body.x+s.body.u*k,s.edge),y:cap(s.body.y+s.body.v*k,s.edge),
    u:s.body.u*.9**age,v:s.body.v*.9**age,born:s.body.t}
 }
 if(echo)return {x:s.origin.x,y:s.origin.y,u:0,v:0,born:s.origin.birth}
}
function risk(s,p,prior,delay){
 const cost=new Float64Array(9),peak=new Float64Array(9)
 for(const b of s.shots){
   if(!b.speed)continue
   const dx=b.x-s.x,dy=b.y-s.y
   if(dx*b.u+dy*b.v>=0)continue
   peak.fill(0)
   const width=34+b.r+p.margin
   for(let h=delay+1;h<=p.horizon;h++){
     const k=drag[h],d=k*b.speed+(h-k)*cruise
     const travel=speed*(h-delay-drag[h-delay])
     const hold=p.prior*(speed*(h-k)-travel)
     const x=dx+b.ux*d-s.u*k-prior.x*hold,y=dy+b.uy*d-s.v*k-prior.y*hold
     if(x*x+y*y>(travel+width*2)**2)continue
     for(let i=0;i<9;i++){
      const a=dirs[i],r=((x-a.x*travel)**2+(y-a.y*travel)**2)/(width*width)
      if(r<2.5)peak[i]=Math.max(peak[i],(2.5-r)/(r+.55)*(1-h/56))
     }
   }
   for(let i=0;i<9;i++)cost[i]+=peak[i]*(b.r/14)
 }
 return cost
}
// Read the last useful observation without filling intervening frames.
// A trailing enemy circle estimates the volley clock from launch age.
export function plan(params){
 const p={...defaults,...params}
 let previous,epoch,period=22,first,flip=1
 return (s,a)=>{
   const point=target(s,p)
   if(!point)return a
   const base=dirs[index(a)],prior=previous??base
   const dx=point.x-s.x,dy=point.y-s.y,d=Math.max(1,Math.hypot(dx,dy)),nx=dx/d,ny=dy/d
   first??=(nx*s.v-ny*s.u>=0?1:-1)
   const delay=s.gaps?p.delay:2
   for(const q of s.shots){
    if(q.r!==10||!q.speed)continue
    const launch=s.t-q.age
    if(epoch===undefined||launch-epoch>=15){
     if(epoch!==undefined&&launch-epoch<=42)period=.65*period+.35*(launch-epoch)
     epoch=launch
     flip=-flip
    }
   }
   const t=s.t,h=p.horizon,k=drag[h],run=speed*(h-delay-drag[h-delay])
   const old=p.prior*(speed*(h-k)-run)
   const ux=s.x+s.u*k+prior.x*old,uy=s.y+s.v*k+prior.y*old
   const tx=cap(point.x+point.u*h*p.drift,s.edge),ty=cap(point.y+point.v*h*p.drift,s.edge)
   const ahead=epoch===undefined?t%period:(t-epoch+delay)%period
   const sw=p.bait?flip*(ahead<p.bait*period?-1:1):Math.floor(t/p.turn)%2?-1:1
   const spin=p.spin*(p.relative?first:1)*sw
   const costs=risk(s,p,prior,delay)
   const other=p.second&&s.gaps?risk(s,p,prior,Math.max(2,delay+p.second)):undefined
   let best=-Infinity,pick=base
   for(const [i,q] of dirs.entries()){
     const ax=ux+run*q.x,ay=uy+run*q.y
     const x=cap(ax,s.edge),y=cap(ay,s.edge)
     const next=Math.hypot(tx-x,ty-y)
     const border=Math.max(0,Math.max(Math.abs(ax),Math.abs(ay))-s.edge+38)
     const lateral=nx*q.y-ny*q.x
     const danger=other?.[i]===undefined?costs[i]:.4*costs[i]+.6*Math.max(costs[i],other[i])
     const score=-p.drive*Math.abs(next-p.gap)/Math.max(run,1)+p.orbit*spin*lateral+p.side*Math.abs(lateral)
       -p.dodge*danger-p.wall*border/68-p.edge*Math.max(0,Math.abs(y-ty)-520)/90
       +p.trust*(q.x*base.x+q.y*base.y)+p.stick*(q.x*prior.x+q.y*prior.y)
     if(score>best){best=score;pick=q}
   }
   if(p.aimOnly||p.residual&&costs[index(a)]<p.residual)pick=base
   previous=pick
   let out=pick===base?a:{...a,dx:pick.dx,dy:pick.dy}
   const mix=s.seen?p.aim:p.recover?p.memory:0
   if(mix&&a.fire){
    const h=delay+p.extra+p.lead*Math.max(0,d-135)/18.1
    const x=cap(point.x+point.u*h,s.edge)-s.x-s.u*(delay-1)
    const y=cap(point.y+point.v*h,s.edge)-s.y-s.v*(delay-1)
    const old=angle(a),desired=Math.atan2(y,x)
    const theta=old+mix*Math.atan2(Math.sin(desired-old),Math.cos(desired-old))
    out={...out,aimX:.55*Math.cos(theta),aimY:.55*960/540*Math.sin(theta)}
   }
   return out
 }
}
