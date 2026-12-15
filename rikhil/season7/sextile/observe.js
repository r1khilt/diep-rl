import {size} from '../builds.js'
const bodyRadius=Math.round(size)
const dot=(x,y)=>x*x+y*y
// Associate across skipped ticks using constant velocity with a gap
// tolerance. Existing tracks claim matches before fresh tracks.
export function follow(row,old,dt){
 const links=[]
 for(const a of old){
   const step=a.count>1?dt:0
   const limit=a.count>1?10+dt*7:4+dt*40
   for(const b of row){
     if(a.r!==b.r)continue
     const err=dot(b.x-a.x-step*a.u,b.y-a.y-step*a.v)
     if(err<limit*limit)links.push({a,b,err:err+(a.count===1?15*15:0)})
   }
 }
 links.sort((i,j)=>i.err-j.err)
 for(const {a,b} of links){
   if(a.taken||b.count>1)continue
   a.taken=true;b.count=a.count+1
   const ux=(b.x-a.x)/dt,uy=(b.y-a.y)/dt
   b.u=ux;b.v=uy
   if(a.count>1){
     const inv=2/(a.dt+dt)
     b.du=(ux-a.u)*inv;b.dv=(uy-a.v)*inv
   }
 }
}
export function survey(){
 let last,body,old=[],irregular=false,regular=true,delivered=0
 const counts=new Map()
 return f=>{
   const t=f.tick,x=f.gridX,y=f.gridY
   const dt=last?t-last.t:1
   const u=last?(x-last.x)/dt:0,v=last?(y-last.y)/dt:0
   if(last&&dt!==1)irregular=true
   if(last&&dt!==2)regular=false
   delivered++
   last={x,y,t}
   const row=[]
   let visible=false
   for(const o of f.entities){
    if(o.self||o.color!==15||o.sides!==1)continue
    const a={x:x+o.x,y:y+o.y,r:o.radius,t,dt,count:1,u:0,v:0,du:0,dv:0}
    if(o.radius===bodyRadius){
     if(body&&t-body.t<=10){
       const h=t-body.t,g=body.count>1?1-.57**h:1
       a.u=g*(a.x-body.x)/h+(1-g)*body.u
       a.v=g*(a.y-body.y)/h+(1-g)*body.v
       a.count=body.count+1
     }
     body=a;visible=true
    }else{
     row.push(a)
     counts.set(o.radius,(counts.get(o.radius)||0)+1)
    }
   }
   follow(row,old,dt)
   old=row
   return {t,x,y,u,v,row,body,visible,dt,irregular,regular:regular&&delivered>2,counts}
 }
}
