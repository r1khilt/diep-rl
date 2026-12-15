import {createAuk} from './index.js'
// A false match in a crowded view can manufacture a very high speed.
// Use the nearest earlier circle of each size before testing the order,
// crossing speeds and directions of the pair. Ignore ambiguous launches.
export function confirmed(){
 let prior,active=false
 return f=>{
  if(active)return true
  const current=[]
  const dt=f.tick-prior?.tick
  for(const q of f.entities){
   if(q.self||q.color!==15||q.sides!==1||q.radius!==10&&q.radius!==14)continue
   const b={x:f.gridX+q.x,y:f.gridY+q.y,r:q.radius}
   current.push(b)
   if(!(dt>0&&dt<=4))continue
   let nearest=Infinity,du,dv
   for(const a of prior.row)if(a.r===b.r){
    const u=(b.x-a.x)/dt,v=(b.y-a.y)/dt
    if(u*u+v*v>=nearest)continue
    nearest=u*u+v*v;du=u;dv=v
   }
   const m=Math.sqrt(nearest)
   if(m<(q.radius===14?33:26)||m>42||q.x*du+q.y*dv>=0)continue
   b.dx=du/m;b.dy=dv/m;b.speed=m
  }
  prior={tick:f.tick,row:current}
  for(const a of current){
   if(a.r!==10||!a.speed)continue
   for(const b of current){
    if(b.r!==14||!b.speed||b.speed<a.speed-.5||a.dx*b.dx+a.dy*b.dy<.915)continue
    const x=a.x-b.x,y=a.y-b.y,along=x*a.dx+y*a.dy
    if(along>80&&along<245&&Math.abs(x*a.dy-y*a.dx)<82)return active=true
   }
  }
  return false
 }
}
export function createPairAuk(p,side,prior){
 let raw,out,changed=false,tick
 const lock=confirmed(),act=createAuk(p,side,f=>(raw=prior(f)))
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
