import {gate} from '../selene/watch.js'
// Each option persists for the engagement. Positive spin follows the
// rival's initial transverse motion, negative spin cuts across it.
export const menu=[[0,0,0],[1,1,270],[-1,1,270],[1,1.7,460],[-1,1.7,460],[0,1.6,185],[0,1.6,510],[1,.55,360],[-1,.55,360]]
export function wrap(pilot,choose){
 const detect=gate(),stats={moved:0}
 let last,out,blocked=false,spin,prev,u=0,v=0
 return Object.assign(f=>{
   if(!f?.alive)return pilot(f)
   if(f.tick===last)return out
   if(last!==undefined&&f.tick-last!==1)blocked=true
   last=f.tick
   const a=out=pilot(f)
   if(blocked)return a
   const b=f.entities.find(q=>!q.self&&q.color===15&&q.sides===1&&q.radius===34)
   if(!b)return a
   const d=Math.max(1,Math.hypot(b.x,b.y)),nx=b.x/d,ny=b.y/d
   if(prev&&prev.t===last-1){
     u=.8*u+.2*(b.x-prev.x)
     v=.8*v+.2*(b.y-prev.y)
   }else u=v=0
   prev={x:b.x,y:b.y,t:last}
   if(!detect(f,b)||!a.fire||last<30)return a
   if(!stats.x){
     const cross=nx*v-ny*u
     spin=Math.sign(cross)||1
     const shots=f.entities.filter(q=>q.color===15&&q.radius<=14)
     stats.x=[d,nx*u+ny*v,Math.abs(cross),Math.abs(ny),shots.length,last,f.healthFraction,
       shots.filter(q=>Math.hypot(q.x,q.y)<280).length,spin*(nx*a.dy-ny*a.dx),nx*a.dx+ny*a.dy]
     stats.arm=choose(stats.x)
   }
   if(!stats.arm||stats.arm>=menu.length)return a
   const [turn,k,r]=menu[stats.arm],push=k*Math.tanh((d-r)/115)
   const x=a.dx+push*nx-turn*k*spin*ny,y=a.dy+push*ny+turn*k*spin*nx
   const q=.383*Math.hypot(x,y)
   const dx=Math.abs(x)>q?Math.sign(x):0,dy=Math.abs(y)>q?Math.sign(y):0
   if(dx!==a.dx||dy!==a.dy){stats.moved++;out={...a,dx,dy}}
   return out
 },{stats})
}


import {learner} from './lead.js'
export function controller(pilot,choose,side){
 const base=wrap(pilot,choose)
 let last,out,aim
 return Object.assign(f=>{
   if(!f?.alive)return base(f)
   if(last===f.tick)return out
   const gap=last!==undefined&&last+1!==f.tick
   last=f.tick
   const a=out=base(f)
   if(gap)base.stats.off=true
   if(base.stats.off||!(base.stats.arm>=menu.length))return out
   const next=(aim??=learner(side))(f,a,base.stats.arm-menu.length+1)
   if(next!==a)base.stats.moved++
   return out=next
 },{stats:base.stats})
}

// A final-range commitment is possible only on the unchanged pilot path.
// The decision sees own HP and range, never the other player's HP.
export function finish(pilot,choose,side,decide){
 const base=controller(pilot,choose,side)
 const stats=base.stats
 let last,out,start
 return Object.assign(f=>{
   if(!f?.alive)return base(f)
   if(last===f.tick)return out
   last=f.tick
   start??=last
   const a=out=base(f)
   if(last-start<1160||stats.arm!==0||stats.off||!a.fire)return a
   const b=f.entities.find(q=>!q.self&&q.color===15&&q.sides===1&&q.radius===34)
   if(!b)return a
   const d=Math.max(1,Math.hypot(b.x,b.y))
   if(!stats.late){
     stats.late=[f.healthFraction,d,last-start]
     stats.rush=decide(stats.late)
   }
   if(!stats.rush||stats.rush===2&&last-start<1320)return a
   const push=1.7*Math.tanh((d-200)/95)
   const x=a.dx+push*b.x/d,y=a.dy+push*b.y/d,q=.383*Math.hypot(x,y)
   const dx=Math.abs(x)>q?Math.sign(x):0,dy=Math.abs(y)>q?Math.sign(y):0
   if(dx!==a.dx||dy!==a.dy){stats.moved++;out={...a,dx,dy}}
   return out
 },{stats})
}
