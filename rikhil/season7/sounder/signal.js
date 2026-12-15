import {lagFilter,slots} from '../drift/filter.js'
import {z} from '../builds.js'
export const visible=f=>f.entities.find(o=>!o.self&&o.color===15&&o.sides===4&&o.radius===31)
const clip=x=>Math.min(2,Math.max(-2,x))
export function detector(side){
 const edge=side*z/2,lag=lagFilter()
 let old=[],retired=false
 return f=>{
   if(retired)return
   const l=lag.observe(f)
   if(l.dt&&l.dt!==2||visible(f)){retired=true;return}
   const units=[]
   let pellets=0
   for(const o of f.entities){
     if(o.self||o.color!==15)continue
     if(o.sides!==1||o.radius===34){retired=true;return}
     if(o.radius===9)pellets++
     if(o.radius!==17)continue
     const x=o.x+l.x,y=o.y+l.y
     let best=28**2,prev
     for(const q of old){
       const loss=(x-q.x-2*q.u)**2+(y-q.y-2*q.v)**2
       if(!q.used&&loss<best&&Math.hypot(x-q.x,y-q.y)<28){best=loss;prev=q}
     }
     if(prev)prev.used=true
     units.push({x,y,dx:o.x,dy:o.y,u:prev?(x-prev.x)/2:0,v:prev?(y-prev.y)/2:0,n:prev?prev.n+1:1})
   }
   old=units
   const live=units.filter(q=>q.n>=3)
   if(!pellets||!live.length||!l.c.half||l.c.points<2||![2,4].includes(l.c.offset))return
   const sum=key=>live.reduce((v,q)=>v+q[key],0)/live.length
   const x=sum('dx'),y=sum('dy'),d=Math.max(1,Math.hypot(x,y)),nx=x/d,ny=y/d
   const u=sum('u'),v=sum('v')
   // Express the regression target in the half-plane above or below the
   // camera, as determined by the squad's current side of the screen.
   const sign=y<0?-1:1
   const a=[1,x/600,sign*y/500,u/8,sign*v/8,l.ux/6,sign*l.uy/6,
      l.x/edge,sign*l.y/edge,units.length/6,pellets/12,d/600,nx,sign*ny,
      l.t/90,Math.min(...live.map(q=>Math.hypot(q.dx,q.dy)))/600,
      (x+u*18)/600,sign*(y+v*18)/600,(edge-Math.abs(l.x))/500,(edge-Math.abs(l.y))/500]
   return {l,live,x,y,u,v,sign,a:a.map(t=>Math.round(clip(t)*1000)/1000)}
 }
}
export function target(s,model){
 const {x,y,u,v,sign,a}=s
 if(!model)return [x+u*14,y+v*14]
 const dot=w=>w.reduce((total,val,i)=>total+val*a[i],0)
 return [x+dot(model.x),y+sign*dot(model.y)]
}
export function createSounder(config,side,pilot){
 const observe=detector(side)
 let last,out
 const stats={active:0,changes:0,first:null}
 const act=f=>{
   if(!f?.alive)return pilot(f)
   if(last===f.tick)return out
   last=f.tick
   const base=out=pilot(f),s=observe(f)
   if(!s||!base.fire)return out
   stats.active++
   stats.first??=f.tick
   const {l}=s,[x,y]=target(s,config.model)
   const {g,h}=slots(l,{fixed:l.c.offset+.5,width:.55,center:1})[0]
   const line=Math.atan2(y-l.uy*(h-1),x-l.ux*(h-1))
   const tilt=(l.t%16>=8?1:-1)*g*Math.PI/12
   const theta=line+tilt
   if(config.aim)out={...out,aimX:.55*Math.cos(theta),aimY:.55*960/540*Math.sin(theta)}
   if(config.motion){
     const dx=Math.cos(line)*config.motion,dy=Math.sin(line)*config.motion
     out={...out,dx:Math.abs(dx)>.39?Math.sign(dx):0,dy:Math.abs(dy)>.39?Math.sign(dy):0}
   }
   if(out.aimX!==base.aimX||out.aimY!==base.aimY||out.dx!==base.dx||out.dy!==base.dy)stats.changes++
   return out
 }
 act.stats=stats
 return act
}
