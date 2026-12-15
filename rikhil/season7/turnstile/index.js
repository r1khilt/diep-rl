import {z} from '../builds.js'
export function detect(){
 let prev=-100,run=0,pairs=0,blocked=false,kind
 return (f,b)=>{
  if(kind||blocked||!b)return kind
  const d=Math.hypot(b.x,b.y)
  if(d<185)return
  let n=0
  for(const o of f.entities){
   if(o.self||o.color!==15||o===b)continue
   const x=o.x-b.x,y=o.y-b.y,r=Math.hypot(x,y)
   if(r<45||r>81)continue
   if(o.radius!==14||o.sides!==1||-(x*b.x+y*b.y)<.60*d*r){blocked=true;return}
   n++
  }
  if(!n)return
  if(f.tick-prev<=1)return
  if(f.tick-prev!==4){run=0;pairs=0}
  prev=f.tick
  run++
  if(n===2)pairs++
  if(run>=5){
    if(pairs===0)kind='Twin'
    if(pairs===2||pairs===3)kind='Triplet'
  }
  return kind
 }
}
export function createTurnstile(p,side,base){
 const edge=z*side/2,watch=detect()
 let prev,last,action,first,active,sign,vx=0,vy=0
 const stats={changed:0,hidden:0,kind:null,at:null}
 const act=f=>{
  if(!f?.alive)return base(f)
  if(last===f.tick)return action
  last=f.tick
  const a=base(f),t=f.tick-(first??=f.tick)
  const b=f.entities.find(o=>!o.self&&o.color===15&&o.radius===34&&o.sides===1)
  const kind=watch(f,b)
  if(b){
   const x=f.gridX+b.x,y=f.gridY+b.y
   const dt=t-prev?.t
   if(dt<=5){vx=.6*vx+.4*(x-prev.x)/dt;vy=.6*vy+.4*(y-prev.y)/dt}
   else vx=vy=0
   prev={x,y,t}
  }
  if(!kind)return action=a
  if(!active){active=p[kind]??p;stats.at=t;stats.kind=kind}
  const q=active,h=t-prev.t
  if(q.keep||h>q.seek||t<stats.at+q.delay)return action=a
  const clip=(x,r=1)=>Math.min(r,Math.max(-r,x))
  const x=clip(prev.x+vx*Math.min(h,12),edge)-f.gridX,y=clip(prev.y+vy*Math.min(h,12),edge)-f.gridY
  const d=Math.max(1,Math.hypot(x,y)),nx=x/d,ny=y/d
  sign??=Math.sign(nx*a.dy-ny*a.dx)||1
  const phase=(t-stats.at-q.delay)%q.period
  if(!h&&phase>=q.on)return action=a
  const press=h?2:clip((d-q.gap)/120)
  const turn=h?0:sign*q.slide*(q.flip&&Math.floor((t-stats.at)/q.period)%2?-1:1)
  const axis=(v,b)=>{const u=v+(h?0:q.inertia*b);return Math.abs(u)<.35?0:Math.sign(u)}
  const dx=axis(nx*press-ny*turn,a.dx),dy=axis(ny*press+nx*turn,a.dy)
  const out={...a,dx,dy}
  if(q.lead!==null||h){
    const lead=h?0:q.lead
    const angle=Math.atan2(y+vy*lead,x+vx*lead)
    out.aimX=.55*Math.cos(angle);out.aimY=.55*960/540*Math.sin(angle)
  }
  if(h)stats.hidden++
  stats.changed++
  return action=out
 }
 act.sample=()=>stats
 return act
}
