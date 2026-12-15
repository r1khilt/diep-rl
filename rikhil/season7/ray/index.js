import {z,accel} from '../builds.js'
const speed=10*accel(0)
const dirs=Array.from({length:9},(_,i)=>{
 const dx=i%3-1,dy=Math.floor(i/3)-1,n=Math.hypot(dx,dy)||1
 return {dx,dy,u:dx/n,v:dy/n}
})
const times=[6,11,16,21,26,31].map(h=>{
 const drift=9*(1-.9**h),t=h-2
 return {h,drift,m:speed*(t-9*(1-.9**t))}
})
// Associate older projectiles first. Track in map coordinates so strafing
// does not masquerade as a change in the escort's travel direction.
function follow(old,objects,x,y){
 const items=objects.map(q=>({x:x+q.x,y:y+q.y,rx:q.x,ry:q.y,r:q.radius,u:0,v:0,n:0}))
 for(const p of old){
   let best=null,e=p.n?64:p.r===9?32**2:18**2
   for(const q of items){
     if(q.n||q.r!==p.r)continue
     const d=(q.x-p.x-p.u)**2+(q.y-p.y-p.v)**2
     if(d<e){best=q;e=d}
   }
   if(best){
     const k=p.n?.38:0
     best.n=p.n+1
     best.u=k*p.u+(1-k)*(best.x-p.x)
     best.v=k*p.v+(1-k)*(best.y-p.y)
   }
 }
 return items.sort((a,b)=>b.n-a.n)
}
export function createRay(p,side,pilot){
 const edge=side*z/2+(p.padding??-38)
 let last,out,blocked=false,locked=false,old=[],prev,body,lastMove,until=0
 let changes=0,plans=0
 const act=f=>{
   if(!f?.alive)return pilot(f)
   if(f.tick===last)return out
   if(last!==undefined&&last+1!==f.tick)blocked=true
   last=f.tick
   const a=out=pilot(f)
   if(blocked)return a
   const x=f.gridX,y=f.gridY,t=f.tick,ux=prev?x-prev.x:0,uy=prev?y-prev.y:0
   prev={x,y}
   let b,escort=false
   const objects=[]
   for(const q of f.entities){
     if(q.self||q.color!==15)continue
     if(q.sides===4&&q.radius===31)b=q
     else if(q.sides===1&&(q.radius===17||q.radius===9)){
       objects.push(q)
       if(q.radius===17)escort=true
     }
   }
   if(!locked&&b&&escort)locked=true
   if(!locked)return a
   if(p.risk||p.gap)old=follow(old,objects,x,y)
   if(b){
     const bx=x+b.x,by=y+b.y,ok=body?.t===t-1
     body={x:bx,y:by,t,u:ok?.75*body.u+.25*(bx-body.x):0,v:ok?.75*body.v+.25*(by-body.y):0}
   }
   if(t-body.t>p.memory||!a.fire)return a
   const dx=body.x-x,dy=body.y-y,d=Math.max(1,Math.hypot(dx,dy))
   if(d<p.close)return a
   if(t>=until){
     plans++
     const hazards=[],dt=t-body.t
     let pressure=0
     for(const q of old){
       const bullet=q.r===9,r=Math.hypot(q.rx,q.ry),v=Math.hypot(q.u,q.v)
       if(bullet&&(!q.n||v<6||r>680))continue
       if(!bullet&&r>520)continue
       const h=-(q.rx*q.u+q.ry*q.v)/Math.max(1,v*v)
       if(bullet&&(h<0||h>45))continue
       if(!bullet&&h>0&&h<38)pressure+=1
       const w=bullet?1:p.unit
       const factor=bullet?Math.min(1,15/v):1
       const positions=times.map(({h,drift})=>{
         const u=bullet?h*factor+drift*(1-factor):drift+.45*(h-drift)
         return [q.rx+u*q.u-ux*drift,q.ry+u*q.v-uy*drift]
       })
       hazards.push({w,positions,b:bullet?1/(p.width**2):1/95**2})
     }
     let min=Infinity
     for(const dir of dirs){
       const tail=times.at(-1)
       const px=x+ux*tail.drift+dir.u*tail.m,py=y+uy*tail.drift+dir.v*tail.m
       const horizon=dt+(p.lead??18)
       const tx=body.x+body.u*horizon,ty=body.y+body.v*horizon
       const range=Math.hypot(px-tx,py-ty)
       let cost=p.drive*(range-d)+p.view*Math.max(0,Math.abs(ty-py)-425)
       if(p.cut){
         const dist=Math.hypot(tx,ty)||1
         const inside=Math.max(0,Math.min(1,(d-365)/250))*p.cut
         cost+=Math.hypot(px-tx+inside*tx/dist,py-ty+inside*ty/dist)-range
       }
       if(p.gap)cost+=p.gap*(pressure>1?-1:1)*(range-d)
       cost+=2*Math.max(0,Math.abs(px)-edge,Math.abs(py)-edge)
       cost-=p.trust*(dir.u*a.dx+dir.v*a.dy)
       cost-=p.stay*(dir.u*(lastMove?.u??0)+dir.v*(lastMove?.v??0))
       for(const {w,positions,b} of hazards){
         let worst=0
         for(let i=0;i<times.length;i++){
           const [rx,ry]=positions[i],m=times[i].m
           const risk=1-b*((rx-m*dir.u)**2+(ry-m*dir.v)**2)
           if(risk>worst)worst=risk
         }
         cost+=p.risk*w*worst
       }
       if(cost<min){min=cost;lastMoveCandidate=dir}
     }
     lastMove=lastMoveCandidate
     until=t+p.repeat
   }
   if(lastMove&&(lastMove.dx!==a.dx||lastMove.dy!==a.dy)){
     changes++
     out={...a,dx:lastMove.dx,dy:lastMove.dy}
   }
   return out
 }
 let lastMoveCandidate
 act.usage=()=>changes
 act.report=()=>({plans,changes})
 return act
}
