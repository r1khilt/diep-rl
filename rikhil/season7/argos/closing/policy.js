import {gate} from '../../selene/watch.js'
export function closing(pilot,select){
 const detect=gate(),stats={moves:0}
 let last,start,out,off=false,mirror=false,prev,hit=0,recent=0
 return Object.assign(f=>{
   if(!f?.alive)return pilot(f)
   if(last===f.tick)return out
   if(last!==undefined&&last+1!==f.tick)off=true
   last=f.tick
   const t=last-(start??=last)
   const a=out=pilot(f)
   if(off)return a
   const b=f.entities.find(q=>!q.self&&q.color===15&&q.sides===1&&q.radius===34)
   if(!mirror)mirror=detect(f,b)
   if(!mirror)return a
   hit*=.997
   recent*=.97
   if(!b)return a
   const d=Math.max(1,Math.hypot(b.x,b.y)),nx=b.x/d,ny=b.y/d
   let enemy=0
   for(const q of f.entities){
     if(q.self||q.sides!==1||![10,14].includes(q.radius))continue
     if(q.color===2&&(q.x-b.x)**2+(q.y-b.y)**2<54**2){
       const w=q.radius===14?1.5:1
       hit+=w;recent+=w
     }
     if(q.color===15&&q.x*q.x+q.y*q.y<220**2)enemy++
   }
   const change=prev&&prev.t===t-1?d-prev.d:0
   prev={t,d}
   if(t<1320||!a.fire)return a
   if(!stats.x){
     stats.x=[f.healthFraction,hit,recent,d,change,enemy]
     stats.arm=select(stats.x)
   }
   const arm=stats.arm
   if(!arm||arm===2&&t<1380||arm===3&&t<1420)return a
   const push=(arm===4?1.15:1.95)*Math.tanh((d-(arm===4?335:145))/95)
   const x=a.dx+push*nx,y=a.dy+push*ny,q=.383*Math.hypot(x,y)
   const dx=Math.abs(x)>q?Math.sign(x):0,dy=Math.abs(y)>q?Math.sign(y):0
   if(dx!==a.dx||dy!==a.dy){stats.moves++;out={...a,dx,dy}}
   return out
 },{stats})
}
