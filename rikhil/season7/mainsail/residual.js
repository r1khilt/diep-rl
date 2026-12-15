import {muzzle,cruise} from '../breakwater/fan.js'
import {z} from '../builds.js'

const clip=(x,max=1)=>Math.max(-max,Math.min(max,x))
const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x))
const flight=Array.from({length:48},(_,h)=>cruise*(h+1-.9**(h+1))+29.5*z*10*(1-.9**h))
// Recursive least squares with a zero prior. Each episode starts from scratch.
// Update only on the exact observed crossing tick, never a future camera.
export function regression(n,penalty=12){
 const weights=new Float64Array(n)
 const covariance=Array.from({length:n},(_,i)=>{
   const row=new Float64Array(n);row[i]=1/penalty;return row
 })
 const predict=x=>weights.reduce((s,w,i)=>s+w*x[i],0)
 function update(x,target){
   const p=covariance.map(row=>row.reduce((s,w,i)=>s+w*x[i],0))
   const scale=1+p.reduce((s,w,i)=>s+w*x[i],0)
   const step=clip(target-predict(x),1.5)/scale
   for(let i=0;i<n;i++){
     weights[i]+=step*p[i]
     for(let j=0;j<n;j++)covariance[i][j]-=p[i]*p[j]/scale
   }
 }
 return {update,predict}
}
export function residual(p){
 const net=regression(12,p.penalty),queue=[]
 let old,vx=0,vy=0,labels=0
 function observe(f,t,b){
   if(!b||old?.t!==t-1){old=null;queue.length=0;vx=vy=0}
   if(!b)return
   const x=f.gridX+b.x,y=f.gridY+b.y
   if(old){vx=.5*(vx+x-old.x);vy=.5*(vy+y-old.y)}
   const ax=old?vx-.9*old.vx:0,ay=old?vy-.9*old.vy:0
   old={x,y,t,vx,vy,ax,ay}
   for(let i=queue.length-1;i>=0;i--){
     const q=queue[i]
     if(q.due>t)continue
     const miss=(y-q.y)*q.u-(x-q.x)*q.v
     if(t===q.due){
       net.update(q.input,clip(miss/60,1.5))
       labels++
     }
     queue.splice(i,1)
   }
 }
 function shift(f,t,b,g,primary,ux,uy){
   const x=f.gridX+ux,y=f.gridY+uy
   const u=Math.cos(primary),v=Math.sin(primary)
   let h=2,d
   for(;h<47;h++){
     const c=9*(1-.9**h)
     d=(old.x-x+c*vx)*u+(old.y-y+c*vy)*v
     if(muzzle[g]+flight[h-2]>=d)break
   }
   const side=(a,b)=>b*u-a*v
   const across=side(vx,vy),delta=side(old.ax,old.ay)
   const drift=side(old.x-x,old.y-y)
   const line=Math.atan2(b.y,b.x)
   const input=[1,clip(drift/60),clip((drift+across*8)/60),clip(across/5),clip(delta),
     clip(side(ux,uy)/5),clip(Math.sin(4*line)),clip(wrap(primary-line)*6),
     clip(across*(h-18)/55),clip(delta*(h-18)/10),clip(side(old.x,old.y)/600),clip(across*g/20)]
   queue.push({due:t+h,input,x,y,u,v})
   if(labels<(p.warm??18)||d<200||d>720)return 0
   const adjustment=clip(60*net.predict(input)*p.gain,p.cap??22)
   return Math.abs(adjustment)<(p.min??4)?0:adjustment/d
 }
 return {observe,shift,count:()=>labels}
}
