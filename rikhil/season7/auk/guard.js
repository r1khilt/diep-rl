import {createAuk} from './index.js'

// A grouped stream of small shots can imitate the order of a larger
// trailing circle. Independently require a fast, nearly radial launch
// near a recently visible body. Measure velocity in world coordinates.
export function fastLaunch(){
 let last,body,locked=false
 return f=>{
  if(locked)return true
  const t=f.tick,x=f.gridX,y=f.gridY,row=[]
  for(const q of f.entities){
   if(q.self||q.color!==15||q.sides!==1)continue
   const a={x:x+q.x,y:y+q.y,r:q.radius,t}
   if(q.radius===34)body=a
   else if(q.radius===14||q.radius===17)row.push(a)
  }
  const dt=last?t-last.t:0
  if(dt>0&&dt<=4&&body&&t-body.t<=4)for(const b of row){
   const dx=b.x-body.x,dy=b.y-body.y
   if(dx*dx+dy*dy>335**2)continue
   for(const p of last.row){
     if(p.r!==b.r)continue
     const u=(b.x-p.x)/dt,v=(b.y-p.y)/dt,m=Math.hypot(u,v)
     if(m<33||m>42)continue
     if((b.x-x)*u+(b.y-y)*v>=0||(dx*u+dy*v)<m*62)continue
     if(Math.abs(dx*v-dy*u)<m*75)return locked=true
   }
  }
  last={t,row}
  return locked
 }
}
export function createGuardedAuk(p,side,prior){
 const check=fastLaunch()
 let raw,changed=false,tick,out
 const act=createAuk(p,side,f=>(raw=prior(f)))
 const guarded=f=>{
  if(!f?.alive)return prior(f)
  if(tick===f.tick)return out
  tick=f.tick
  const result=act(f)
  changed=check(f)&&act.changed()
  return out=changed?result:raw
 }
 guarded.changed=()=>changed
 return guarded
}
