import {createAuk} from './index.js'
import {estimate} from '../knot/gauge.js'

// Require two independently observed launches, separated enough to
// avoid counting the two sizes in one burst as separate volleys.
export function volley(){
 let body,tracks=[],votes=[],locked=false,last=-Infinity
 return f=>{
  if(locked||!f?.alive||last>=f.tick)return locked
  const t=last=f.tick,row=[]
  let center
  for(const q of f.entities){
   if(q.self||q.color!==15||q.sides!==1)continue
   const b={x:f.gridX+q.x,y:f.gridY+q.y,r:q.radius}
   if(b.r===34)center=b
   else if(b.r===10||b.r===14)row.push(b)
  }
  votes=votes.filter(v=>t-v.t<=100)
  tracks=tracks.filter(p=>{
   const dt=t-p.t
   if(dt>7)return false
   let match,speed
   for(const q of row){
    if(q.used||q.r!==p.r)continue
    const x=q.x-p.x,y=q.y-p.y
    if(x*p.u+y*p.v<=0||Math.abs(x*p.v-y*p.u)>2+3*dt)continue
    const s=20+3*estimate(Math.hypot(x,y),dt)
    if(s<40||s>65)continue
    if(match)return false
    match=q;speed=s
   }
   if(!match)return false
   match.used=true
   if(dt<2)return true
   if(speed>=44){
    if(votes.some(v=>p.t-v.t>=14&&Math.abs(speed-v.speed)<=4))locked=true
    votes.push({t:p.t,speed})
   }
   return false
  })
  if(center){
   const dt=t-body?.t
   const x=center.x+(dt<=8?(body.x-center.x)/dt:0)
   const y=center.y+(dt<=8?(body.y-center.y)/dt:0)
   for(const q of row){
    if(q.used)continue
    const a=q.x-x,b=q.y-y,d=Math.hypot(a,b)
    if(Math.abs(d-(q.r===10?75:65))<=5)tracks.push({...q,t,u:a/d,v:b/d})
   }
   body={...center,t}
  }
  return locked
 }
}
export function createVolleyAuk(p,side,prior){
 let raw,out,changed=false,tick
 const lock=volley(),act=createAuk(p,side,f=>(raw=prior(f)))
 const guarded=f=>{
   if(!f?.alive)return prior(f)
   if(tick===f.tick)return out
   tick=f.tick
   const proposal=act(f)
   changed=lock(f)&&act.changed()
   return out=changed?proposal:raw
 }
 guarded.changed=()=>changed
 return guarded
}
