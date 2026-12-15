import {z} from '../builds.js'
const clip=(x,r=1)=>Math.max(-r,Math.min(r,x))
const keys=(x,y)=>{
 const q=.383*Math.hypot(x,y)
 return {dx:Math.abs(x)>q?Math.sign(x):0,dy:Math.abs(y)>q?Math.sign(y):0}
}
// First identify the square hull and a separate round escort. Choose once
// from this public prefix. Actions are relative to the original departure
// bearing and evolve into intercepts or a return to the frozen pilot.
export function eddyline(base,side,choose){
 const edge=side*z/2+88,stats={changes:0}
 let last,out,prev,first,target,start,hand,p,leg=0,peak=0,heat=0,hp=1
 const act=f=>{
   if(!f?.alive)return base(f)
   if(f.tick===last)return out
   last=f.tick
   const a=out=base(f)
   if(p===null)return a
   const x=f.gridX,y=f.gridY,t=last-(first??=last),dt=t-prev?.t
   const ux=dt?(x-prev.x)/dt:0,uy=dt?(y-prev.y)/dt:0
   heat=heat*.935**(dt||1)+Math.max(0,hp-f.healthFraction)
   hp=f.healthFraction
   prev={t,x,y}
   let b,units=0,near=0,shots=0,rx=0,ry=0
   for(const q of f.entities){
     if(q.self||q.color!==15)continue
     if(q.sides===4&&q.radius===31)b=q
     if(q.sides===1&&q.radius===17){
       units++;rx+=q.x;ry+=q.y
       if(q.x*q.x+q.y*q.y<300**2)near++
     }
     if(q.radius===9&&q.x*q.x+q.y*q.y<250**2)shots++
   }
   if(b){
     const px=x+b.x,py=y+b.y,h=t-target?.t,w=h<=8?.72**h:0
     const u=w?w*target.u+(1-w)*(px-target.x)/h:0,v=w?w*target.v+(1-w)*(py-target.y)/h:0
     target={x:px,y:py,u,v,t}
     peak=Math.max(peak,Math.hypot(u,v))
   }
   if(!target)return a
   const age=t-target.t
   const dx=target.x-x,dy=target.y-y,d=Math.max(1,Math.hypot(dx,dy)),nx=dx/d,ny=dy/d
   const cross=(u,v)=>nx*v-ny*u,dot=(u,v)=>nx*u+ny*v
   if(start===undefined){
     if(!b||!units)return a
     start=t
     hand=Math.sign(cross(target.u,target.v))||Math.sign(cross(x,y))||1
     stats.x=[t,d,Math.abs(ny),edge,dot(target.u,target.v),hand*cross(target.u,target.v),
       dot(ux,uy),hand*cross(ux,uy),dot(x,y),hand*cross(x,y),dt||0,units,near,shots,
       dot(rx,ry)/units,hand*cross(rx,ry)/units,f.healthFraction,peak]
     p=choose(stats.x)
     if(!p)return a
   }
   const elapsed=t-start
   if(elapsed>=p.end||d<p.stop||age>p.memory)return a
   const rush=elapsed>=p.release||near>=p.trigger
   if(rush)leg=1
   const h=leg?p.lead:0
   let gx=clip(target.x+target.u*(age+h),edge)-x,gy=clip(target.y+target.v*(age+h),edge)-y
   const r=Math.max(1,Math.hypot(gx,gy))
   gx/=r;gy/=r
   const pressured=leg&&p.alarm!==undefined&&(shots+heat*50+near*1.25>=p.alarm)
   const radial=leg?p.push+(pressured?p.dodge:0):p.back
   const sideBias=p.reactive?clip(cross(target.u,target.v)/4):hand
   const across=sideBias*(leg?p.sweep+(pressured?p.panic:0):p.turn)
   const trust=leg?p.trust:p.keep
   const inward=leg?p.inward:0
   const mx=gx*radial-across*gy+trust*a.dx-inward*x/edge
   const my=gy*radial+across*gx+trust*a.dy-inward*y/edge
   const {dx:kx,dy:ky}=keys(mx,my)
   let next={...a,dx:kx,dy:ky}
   if(elapsed<p.mask){
     if(p.reverse){
       next={...next,aimX:-.54*gx,aimY:-.96*gy,fire:true}
     }else next.fire=false
   }
   if(kx!==a.dx||ky!==a.dy||next.fire!==a.fire||next.aimX!==a.aimX||next.aimY!==a.aimY){
     stats.changes++
     out=next
   }
   return out
 }
 act.stats=stats
 act.usage=()=>stats.changes
 return act
}
