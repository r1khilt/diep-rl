import {lagFilter,slots} from '../drift/filter.js'
import {drag} from './track.js'
const clamp=(x,m)=>Math.max(-m,Math.min(x,m))
const turn=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b))
const horizons=[6,12,18,24,32,42]
function features(s){
 const {x,y,u,v,ax,ay}=s.body
 return [u/4,v/4,ax*1.8,ay*1.8,(x-s.x)/600,(y-s.y)/520,
   Math.sign(x)*Math.max(0,1-(s.edge-Math.abs(x))/150),
   Math.sign(y)*Math.max(0,1-(s.edge-Math.abs(y))/150)]
}
// Predict opponents that repeatedly strafe, turn or hug a wall. A label
// enters the cache only after the later body position has been seen.
export function motionMemory(){
 const recent=[],banks=horizons.map(()=>[])
 let prev
 return s=>{
   if(!s.seen)return
   const q={...s.body,f:features(s),next:0}
   if(prev&&s.t-prev.t>9)recent.length=0
   prev=q
   for(const old of recent){
     const h=q.t-old.t
     while(old.next<horizons.length&&h>=horizons[old.next]){
       const j=old.next++
       if(h>horizons[j]+3)continue
       banks[j].push({f:old.f,u:(q.x-old.x)/h,v:(q.y-old.y)/h})
       if(banks[j].length>74)banks[j].shift()
     }
   }
   recent.push(q)
   while(q.t-recent[0].t>=42)recent.shift()
   return (h,p)=>{
     const bank=banks[horizons.reduce((best,r,j)=>Math.abs(h-r)<Math.abs(h-horizons[best])?j:best,0)]
     let du=0,dv=0,total=0
     for(const b of bank){
       let dist=0
       for(let i=0;i<q.f.length;i++)dist+=(b.f[i]-q.f[i])**2
       const w=1/(.3+dist)**2
       du+=b.u*w;dv+=b.v*w;total+=w
     }
     const c=drag[Math.min(80,Math.max(0,Math.round(h)))]
     const gain=p.learn*total/(total+3)
     const scale=h*p.carry+(1-p.carry)*c
     return [q.x+(1-gain)*(scale*q.u+p.curve*(h-c)*q.ax)+(total?gain*h*du/total:0),
       q.y+(1-gain)*(scale*q.v+p.curve*(h-c)*q.ay)+(total?gain*h*dv/total:0)]
   }
 }
}
export const settings={mix:1,lead:.87,extra:0,carry:.55,curve:0,learn:.6,center:1.8,
 sharp:1,width:1,shift:0,wings:1,preserve:.05,dist:0,swap:8}
export function guidance(options){
 const p={...settings,...options},filter=lagFilter(),memory=motionMemory()
 return (f,s,a,on)=>{
   const l=filter.observe(f),predict=memory(s)
   const finish=act=>filter.remember(l,act)
   if(!on||!predict||!a.fire)return finish(a)
   const d=Math.hypot(s.body.x-s.x,s.body.y-s.y)
   if(d<p.dist)return finish(a)
   const fixed=!s.gaps?2:s.half?(l.c.offset===2?2.5:4.5):0
   const paths=slots(l,{fixed:fixed?fixed+p.shift:0,sharp:p.sharp,width:p.width,center:p.center})
   const raw=Math.atan2(a.aimY*540,a.aimX*960)
   const requests=[]
   const sign=Math.floor(s.t/p.swap)%2?1:-1
   for(const {h,g,weight} of paths.slice(0,p.wings)){
     const eta=Math.max(1,h+p.extra+p.lead*Math.max(0,d-142)/18)
     const [X,Y]=predict(eta,p)
     const phi=Math.atan2(clamp(Y,s.edge)-s.y-s.v*(h-1),clamp(X,s.edge)-s.x-s.u*(h-1))
     const off=g*Math.PI/12
     requests.push({weight,bearings:[phi+sign*off,phi-sign*off]})
   }
   let chosen=raw,best=-Infinity
   const precision=Math.max(2,d*d/(54+.07*d)**2)
   for(const angle of [...requests.flatMap(q=>q.bearings),raw]){
     let value=angle===raw?p.preserve*(requests[0]?.weight??1):0
     for(const req of requests){
       const error=1-Math.max(...req.bearings.map(b=>Math.cos(b-angle)))
       value+=req.weight*Math.exp(-precision*error)
     }
     if(value>best){best=value;chosen=angle}
   }
   const angle=raw+p.mix*turn(chosen,raw)
   return finish({...a,aimX:.55*Math.cos(angle),aimY:.55*960/540*Math.sin(angle)})
 }
}
