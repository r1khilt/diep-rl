import {watch} from '../bastion/index.js'
import {z,accel} from '../builds.js'
const clip=(x,r=2)=>Math.max(-r,Math.min(r,x))
const dirs=Array.from({length:8},(_,i)=>{
 const dx=Math.round(Math.cos(i*Math.PI/4))||0,dy=Math.round(Math.sin(i*Math.PI/4))||0
 const h=Math.hypot(dx,dy)
 return {dx,dy,u:dx/h,v:dy/h}
})
const speed=10*accel(0)
export function encode(s,a,hp,edge){
 const {nx,ny,x,y,u,v,d,vx,vy,units,pellets}=s
 const dot=(a,b)=>a*nx+b*ny,cross=(a,b)=>nx*b-ny*a
 let closest=999,pressure=0,flank=0,flow=0
 for(const q of units){
   const f=dot(q.x-x,q.y-y),l=cross(q.x-x,q.y-y)
   closest=Math.min(closest,Math.hypot(f,l))
   const w=Math.exp(-.5*((l/100)**2+((f-180)/250)**2))
   pressure+=w;flank+=w*l/100;flow+=w*cross(q.u,q.v)/6
 }
 const values=[(d-500)/260,dot(u,v)/6,cross(u,v)/6,dot(vx,vy)/6,cross(vx,vy)/6,
   (closest-300)/240,pressure/3,flank/2,flow/2,units.length/6,pellets.length/15,
   dot(a.dx,a.dy),cross(a.dx,a.dy),dot(x,y)/edge,cross(x,y)/edge,
   (edge-Math.max(Math.abs(s.a),Math.abs(s.b)))/240,1-hp,s.sync.delay-3,
   nx**4+ny**4,nx*ny*(nx*nx-ny*ny)*4,Math.min(1,s.t/180)]
 return values.map(v=>Math.round(64*clip(v))/64)
}
// Pick two successive acceleration directions. Simulate drag exactly for
// constant controls per segment, then replan the second segment on camera.
const coast=t=>9*(1-.9**t)
function preview(s,edge,arm){
 const {x,y,u,v,nx,ny,d,a,b,vx,vy}=s
 const sign=arm===2?-1:arm===3?1:0
 const width=sign*clip((d-125)*.63,172)*(d>125?1:0)
 const tx=a+vx*15-ny*width,ty=b+vy*15+nx*width
 const wait=Math.min(4,s.sync.delay)
 const project=(px,pv,q,t)=>px+pv*coast(t)+speed*q*(t-coast(t))
 const startX=x+u*coast(wait),startY=y+v*coast(wait)
 const slope=.9**wait,fade=.9**13
 let best=Infinity,choice
 function loss(px,py,t){
   const outside=Math.max(0,Math.abs(px)-edge+45,Math.abs(py)-edge+45)
   let cost=outside*outside*.1
   for(const q of s.units){
     const dx=q.x+q.u*t-px,dy=q.y+q.v*t-py
     const ds=dx*dx+dy*dy
     if(ds<155**2)cost+=(sign?190:40)*(1-ds/155**2)**2
   }
   return cost
 }
 for(const first of dirs){
   const xx=project(startX,u*slope,first.u,13),yy=project(startY,v*slope,first.v,13)
   const ux=u*slope*fade+speed*first.u*(1-fade),uy=v*slope*fade+speed*first.v*(1-fade)
   const initial=loss(xx,yy,13+wait)+.22*Math.hypot(tx-xx,ty-yy)
   for(const last of dirs){
     const px=project(xx,ux,last.u,15),py=project(yy,uy,last.v,15)
     const score=initial+Math.hypot(tx-px,ty-py)+loss(px,py,28+wait)+3*(1-first.u*last.u-first.v*last.v)
     if(score<best){choice=first;best=score}
   }
 }
 return choice
}
export function choose(model,x){
 if(Number.isInteger(model))return model
 let best=model.margin,arm=0
 for(const [i,trees] of model.forest.entries()){
   let value=0
   for(let node of trees){
     while(Array.isArray(node))node=x[node[0]]<=node[1]?node[2]:node[3]
     value+=node
   }
   if(value/trees.length>best){best=value/trees.length;arm=i+1}
 }
 return arm
}
export function createSolent(model,side,pilot){
 const observe=watch(),edge=side*z/2
 const stats={x:null,arm:0,at:null,changes:0}
 let last,action,retired=false,held,until=-1
 const act=f=>{
   if(!f?.alive)return pilot(f)
   if(last===f.tick)return action
   if(last!==undefined&&f.tick-last!==2)retired=true
   last=f.tick
   const a=pilot(f)
   if(retired)return action=a
   const s=observe(f)
   if(!s||s.age>6)return action=a
   if(!stats.x){
     if(s.t<18||s.age||s.d>820||!s.units.length||s.sync.broken||!s.sync.aligned||![2,4].includes(s.sync.offset))return action=a
     stats.x=encode(s,a,f.healthFraction,edge)
     stats.arm=choose(model,stats.x)
     stats.at=s.t
   }
   if(!stats.arm||s.t-stats.at>=124||s.d<105){retired=true;return action=a}
   if(s.t>=until){
     held=preview(s,edge,stats.arm)
     until=s.t+8
   }
   if(a.dx===held.dx&&a.dy===held.dy)return action=a
   stats.changes++
   return action={...a,dx:held.dx,dy:held.dy}
 }
 act.stats=stats
 return act
}
