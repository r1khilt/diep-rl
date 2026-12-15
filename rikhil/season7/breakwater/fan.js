// Screen-space launch geometry and causal phase estimation.
import {z} from '../builds.js'
export const H=23,rad=Math.PI/12,cruise=41*z
export const launch=[0,3,6,8,11,14]
export const group=Array.from({length:16},(_,i)=>launch.indexOf(i))
export const coast=Array.from({length:H+1},(_,h)=>9*(1-.9**h))
export const muzzle=Array.from({length:6},(_,g)=>(95-6*g)*1.01**44*z)
export const travel=coast.map((c,h)=>cruise*h+c*29.5*z/.9)
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
export function rhythm(){
 const votes=new Float64Array(16),bias=new Float64Array(6)
 let phase=0,previous,seen=-Infinity
 return (f,s)=>{
   const {x,y,t,rx,ry}=s
   const prior=previous
   previous={t,x:x+rx,y:y+ry}
   if(prior&&t===prior.t+1){
     const a=prior.x-x,b=prior.y-y
     let center=false
     for(const q of f.entities){
       if(q.self||q.color!==15||q.sides!==1||q.radius!==14)continue
       if(Math.abs(Math.hypot(q.x-a,q.y-b)-muzzle[0])<2.5)center=true
     }
     if(center){
       for(let j=0;j<16;j++)votes[j]*=.83
       const offset=t%16
       votes[offset]++
       if(votes[offset]>votes[phase])phase=offset
       seen=t
     }
     const g=group[(t+16-phase)%16]
     if(g>=0){
       const line=Math.atan2(-b,-a)
       let best=.4,err
       for(const q of f.entities){
         if(q.self||q.color!==15||q.sides!==1||q.radius!==(g?10:14))continue
         const dx=q.x-a,dy=q.y-b
         if(Math.abs(Math.hypot(dx,dy)-muzzle[g])>2.5)continue
         const e=wrap(Math.atan2(dy,dx)-line)
         if(Math.abs(e)<best){best=Math.abs(e);err=e}
       }
       if(err!==undefined)bias[g]+=.21*(err-bias[g])
     }
   }
   return {phase,locked:t-seen<=38,bias,prior}
 }
}
