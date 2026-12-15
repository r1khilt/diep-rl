import {z} from '../builds.js'

const radii=[10,14,17]
const cruise=1.4*41*z
const clamp=(x,l,h)=>Math.max(l,Math.min(h,x))
export const drag=Array.from({length:96},(_,i)=>9*(1-.9**i))
// Keep a short asynchronous history. A linked projectile observed on
// one side of a missing frame can still vote on the next visible one.
function match(rows,prior,h){
 if(h<=0||h>9)return
 const options=[]
 for(const b of rows)for(const p of prior){
   if(p.r!==b.r)continue
   const u=(b.x-p.x)/h,v=(b.y-p.y)/h,m=Math.hypot(u,v)
   if(m<14||m>45)continue
   const loss=p.u===undefined?12+.25*Math.abs(33-m):Math.hypot(p.u-u,p.v-v)
   if(loss>22)continue
   options.push({b,p,u,v,m,loss})
 }
 options.sort((a,b)=>a.loss-b.loss)
 for(const {b,p,u,v,m} of options){
   if(b.u!==undefined||p.used)continue
   p.used=true
   const vm=cruise+(m-cruise)*h*.9**h/drag[h]
   b.ux=u/m;b.uy=v/m;b.speed=vm;b.u=vm*b.ux;b.v=vm*b.uy
   b.id=p.id;b.length=p.length+1
   // Use drag as a rough inverse time-of-flight estimate. Impact,
   // lower bullet speed and integer pixels make old tracks uncertain.
   const age=clamp(Math.round(Math.log(clamp((vm-cruise)/(30*z),.035,1))/Math.log(.9)),1,32)
   b.age=age
   const d=75+cruise*age+30*z*drag[age]
   b.ox=b.x-b.ux*d;b.oy=b.y-b.uy*d
 }
}
function pairs(a,b){
 if(a.id===b.id||a.r>=b.r||a.speed<26||b.speed<29||a.ux*b.ux+a.uy*b.uy<.88)return false
 const dx=a.x+a.u*(b.t-a.t)-b.x,dy=a.y+a.v*(b.t-a.t)-b.y
 const along=dx*a.ux+dy*a.uy,across=Math.abs(dx*a.uy-dy*a.ux)
 return along>=64&&along<=(b.r-a.r>5?402:267)&&across<100
}
export function tracking(side){
 const edge=side*z/2
 let last,body,first,origin,tracks=[],history=[],gaps=0,half=true,peak=0
 let paired=false,big=false,sequence=0
 return f=>{
  const now=f.tick,t=now-(first??=now),dt=last?now-last.now:1
  const x=f.gridX,y=f.gridY,u=last?(x-last.x)/dt:0,v=last?(y-last.y)/dt:0
  if(last&&dt!==2)half=false
  if(dt>1)gaps++
  peak=Math.max(peak,dt)
  let seen=false
  const shots=[]
  for(const q of f.entities){
    if(q.color!==15||q.self||q.sides!==1)continue
    const a=x+q.x,b=y+q.y
    if(q.radius===34){
      const h=body?t-body.t:Infinity
      const m=h<=7?Math.pow(.46,h):0
      const dx=h<=7?(a-body.x)/h:0,dy=h<=7?(b-body.y)/h:0
      const vx=m*(body?.u??0)+(1-m)*dx,vy=m*(body?.v??0)+(1-m)*dy
      const ax=h<=7?(vx-body.u)/h:0,ay=h<=7?(vy-body.v)/h:0
      body={x:a,y:b,u:vx,v:vy,ax,ay,t}
      seen=true
    }else if(radii.includes(q.radius))shots.push({x:a,y:b,r:q.radius,t,id:sequence++,length:1})
   }
   match(shots,tracks,dt)
   tracks=shots;last={now,x,y}
   history=history.filter(b=>t-b.t<=6)
   for(const b of shots){
     if(b.speed===undefined||b.u*(b.x-x)+b.v*(b.y-y)>=0)continue
     history.push(b)
     if(b.r===17&&b.speed>=27)big=true
     const birth=t-b.age
     if(!origin||birth>origin.birth)origin={x:clamp(b.ox,-edge,edge),y:clamp(b.oy,-edge,edge),birth}
   }
   if(!paired)for(const q of history)for(const r of history)if(pairs(q,r))paired=true
   return {x,y,u,v,t,dt,edge,body,seen,shots,paired,big,history,gaps,half,peak,origin}
 }
}
