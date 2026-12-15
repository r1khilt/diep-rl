// Closed-loop spacing exploits the difference between the two camera
// rectangles. Chase a narrow strip where our view includes their body
// but our body is outside theirs. Evaluate wall room *before* choosing
// an axis and fall back to the underlying planner when boxed in.
import {z,accel} from '../builds.js'
const dirs=Array.from({length:8},(_,i)=>{
 const dx=Math.round(Math.cos(i*Math.PI/4))||0,dy=Math.round(Math.sin(i*Math.PI/4))||0
 const d=Math.hypot(dx,dy)
 return {dx,dy,x:dx/d,y:dy/d}
})
const cap=(x,m)=>Math.min(m,Math.max(-m,x))
export const defaults={start:0,end:1e5,horizon:21,band:601,room:110,stick:40,width:45,
 trust:1,weight:2.6,exit:125,lean:.65,side:1,lead:.85,urgent:7,danger:120,turn:45,stale:18}
export function veil(build,side,params){
 const p={...defaults,...params},edge=side*z/2,speed=10*accel(build.stats[0])
 const h=p.horizon,c=9*(1-.9**h),travel=speed*(h-2-9*(1-.9**(h-2)))
 let last
 return (s,move)=>{
   if(s.t<p.start||s.t>=p.end||s.age>p.stale)return move
   const us=[s.x+c*s.u,s.y+c*s.v]
   const them=[cap(s.a+h*p.lead*s.vx,edge),cap(s.b+h*p.lead*s.vy,edge)]
   const lanes=[]
   for(let i=0;i<2;i++){
     if(i===0&&p.onlyY)continue
     const target=p.band+(i===0?448:0)
     for(const sign of [-1,1]){
       const open=edge-sign*them[i]-target
       if(open< -p.room)continue
       const gap=sign*(us[i]-them[i])
       const key=(i+1)*sign
       const cost=Math.max(0,target-gap)+Math.max(0,-open)*1.5-(last===key?p.stick:0)
       lanes.push({i,key,sign,gap,target,cost})
     }
   }
   if(!lanes.length)return move
   const {i,key,sign,gap,target}=lanes.reduce((a,b)=>a.cost<b.cost?a:b)
   const other=1-i
   if(gap<target-p.exit&&p.exit<1000)return move
   last=key
   let best=-Infinity,pick=move
   for(const q of dirs){
     const route=[q.x,q.y]
     const next=cap(us[i]+travel*route[i],edge)
     const cross=cap(us[other]+travel*route[other],edge)
     const diff=sign*(next-them[i])-target
     const lateral=cross-them[other]
     const spin=Math.floor(s.t/p.turn)%2?-1:1
     const extra=p.side*spin*route[other]-p.lean*Math.abs(lateral)/180
     const cost=(diff>0?.85:1)*Math.abs(diff)/p.width
     let risk=0
     for(const r of s.rounds){
       if(!r.known)continue
       const dx=r.x-s.x,dy=r.y-s.y
       if(dx*dx+dy*dy>p.danger**2)continue
       const vx=r.u-s.u,vy=r.v-s.v
       const t=-(dx*vx+dy*vy)/(vx*vx+vy*vy+1)
       if(t<2||t>h)continue
       const a=speed*(t-2-9*(1-.9**(t-2)))
       const delta=((dx+t*vx-a*q.x)**2+(dy+t*vy-a*q.y)**2)/55**2
       risk+=Math.max(0,1.8-delta)/(delta+.55)
     }
     const score=extra-p.weight*cost-p.urgent*risk+p.trust*(q.x*move.dx+q.y*move.dy)
     if(score>best){best=score;pick=q}
   }
   return {...move,dx:pick.dx,dy:pick.dy}
 }
}
