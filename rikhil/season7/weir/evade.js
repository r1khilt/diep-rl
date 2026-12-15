import {classify} from '../surge/breach.js'
import {accel,z} from '../builds.js'
const dirs=Array.from({length:9},(_,i)=>{
 const dx=i%3-1,dy=Math.floor(i/3)-1,n=Math.hypot(dx,dy)||1
 return {dx,dy,x:dx/n,y:dy/n}
})
const coast=Array.from({length:48},(_,i)=>9*(1-.9**i))
const speed=10*accel(0),clamp=x=>Math.max(-1,Math.min(x,1))
export function match(rows,old,dt){
 if(dt>7||dt<1)return
 const pairs=[]
 for(const q of rows)for(const b of old){
   if(q.r!==b.r)continue
   const u=(q.x-b.x)/dt,v=(q.y-b.y)/dt,m=Math.hypot(u,v)
   if(q.r===7&&(m<10||m>37)||q.r!==7&&m>26)continue
   const cost=b.steps?(u-b.u)**2+(v-b.v)**2:25+.35*(m-(q.r===7?24:0))**2
   if(cost<175)pairs.push({q,b,u,v,cost})
 }
 pairs.sort((a,b)=>a.cost-b.cost)
 for(const {q,b,u,v} of pairs)if(!b.used&&!q.steps){
   b.used=true
   q.u=u;q.v=v;q.steps=(b.steps||0)+1
 }
}
// Evaluate holding one of the nine legal commands. During the estimated
// input delay only coasting is credited. Include a separate trap decay.
export function costs(rows,s,p,delay){
 const cost=new Float64Array(9)
 for(const q of rows){
   const shell=q.r===7
   const dx=q.x-s.x,dy=q.y-s.y
   if(shell&&(!q.steps||dx*q.u+dy*q.v>0))continue
   if(!shell&&dx*dx+dy*dy>500**2)continue
   const cruise=shell?Math.min(1.25,41*z/Math.hypot(q.u,q.v)):0
   const radius=(34+q.r+(shell?p.margin:24))**2
   const peak=new Float64Array(9)
   for(let h=delay+1;h<=p.horizon;h+=2){
     const flight=coast[h]+cruise*(h-coast[h]),reach=speed*(h-delay-coast[h-delay])
     const ax=dx+flight*q.u-s.ux*coast[h],ay=dy+flight*q.v-s.uy*coast[h]
     if(ax*ax+ay*ay>(reach+140)**2)continue
     for(let i=0;i<9;i++){
       const d=dirs[i],e=((ax-d.x*reach)**2+(ay-d.y*reach)**2)/radius
       if(e<2)peak[i]=Math.max(peak[i],(1-h/52)*(2-e)/(.36+e))
     }
   }
   for(let i=0;i<9;i++)cost[i]+=peak[i]*(shell?1:p.trap)
 }
 return cost
}
export const defaults={margin:14,trap:5,delay:5,gap:370,approach:.25,avoid:2,hold:1,slide:.3,turn:57,horizon:28,blind:60,threshold:.1}
export function createEvade(params,side,base){
 const classifyFrame=classify(),edge=z*side/2
 let old=[],prior,body,action,half=true,regular=true
 const stats={at:null,kind:null,changed:0,visits:0}
 const act=f=>{
   if(!f?.alive)return base(f)
   if(f.tick===prior?.t)return action
   const a=base(f),kind=classifyFrame(f)
   const x=f.gridX,y=f.gridY,t=f.tick,dt=t-prior?.t
   if(prior){
     if(dt!==1)regular=false
     if(dt!==2)half=false
   }
   const s={x,y,t,ux:dt?(x-prior.x)/dt:0,uy:dt?(y-prior.y)/dt:0}
   prior=s
   const row=[]
   for(const q of f.entities){
     if(q.self||q.color!==15)continue
     if(q.sides===1&&q.radius===34)body={x:x+q.x,y:y+q.y,t}
     if((q.sides===1&&q.radius===7)||(q.sides===3&&q.radius===15))row.push({x:x+q.x,y:y+q.y,r:q.radius,u:0,v:0})
   }
   if(kind!=='Gunner'){old=row;return action=a}
   stats.kind=kind;stats.at??=t
   const id=regular?'regular':half?'sampled':'irregular'
   const p=params[id]??params
   match(row,old,dt)
   old=row
   if(p.keep||!body||t-body.t>p.blind)return action=a
   const delay=regular?2:half?4:p.delay
   const risk=costs(row,s,p,delay)
   const ix=(a.dx+1)+3*(a.dy+1)
   if(risk[ix]<p.threshold)return action=a
   stats.visits++
   const rx=body.x-x,ry=body.y-y,d=Math.max(1,Math.hypot(rx,ry))
   const press=p.approach*clamp((d-p.gap)/105),turn=p.slide*(Math.floor(t/p.turn)%2?1:-1)
   const mx=p.hold*a.dx+(press*rx-turn*ry)/d-.5*(x/edge)**5
   const my=p.hold*a.dy+(press*ry+turn*rx)/d-.5*(y/edge)**5
   let best=-Infinity,dir
   for(let i=0;i<9;i++){
     const w=dirs[i],score=mx*w.x+my*w.y-risk[i]*p.avoid
     if(score>best){best=score;dir=w}
   }
   if(dir.dx===a.dx&&dir.dy===a.dy)return action=a
   stats.changed++
   return action={...a,dx:dir.dx,dy:dir.dy}
 }
 act.sample=()=>stats
 return act
}
