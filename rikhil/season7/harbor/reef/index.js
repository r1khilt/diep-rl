import {classify} from '../../surge/breach.js'
import {lagFilter,slots} from '../../drift/filter.js'
import {z} from '../../builds.js'
const clamp=(x,d)=>Math.max(-d,Math.min(x,d))
// Place the command between adjacent fan releases. A stable wing keeps
// the recoil direction from alternating on uncertain delivery.
// The small red circles are distinct from triangular swarms. Require
// two together, or one across two different source frames.
export function scout(){
 let seen=-Infinity,locked=false
 return f=>{
  if(locked)return true
  let n=0
  for(const o of f.entities)if(!o.self&&o.color===15&&o.sides===1&&o.radius===7)n++
  if(n>=2||n&&f.tick>seen&&f.tick-seen<=12)locked=true
  if(n)seen=f.tick
  return locked
 }
}
export function createReef(p,side,base){
 const scan=scout(),filter=lagFilter(),detect=classify(),edge=side*z/2
 const stats={at:null,changes:0,first:null,seen:0}
 let last,out,target,wing,gaps=0,maxGap=0,half=true
 const act=f=>{
  if(!f?.alive)return base(f)
  if(f.tick===last)return out
  const a=base(f),s=filter.observe(f),kind=detect(f)
  const done=q=>out=filter.remember(s,q)
  const {t,x,y,ux,uy,dt}=s
  if(last!==undefined){
   if(dt!==2)half=false
   if(dt>1)gaps++
   maxGap=Math.max(maxGap,dt)
  }
  last=f.tick
  const body=f.entities.find(o=>!o.self&&o.color===15&&o.sides===1&&o.radius===34)
  if(body){
   const u=x+body.x,v=y+body.y,h=t-target?.t
   const k=h<=9?.78**h:0
   target={x:u,y:v,t,vx:k?k*target.vx+(1-k)*(u-target.x)/h:0,vy:k?k*target.vy+(1-k)*(v-target.y)/h:0}
  }
  const early=p.early&&scan(f)
  if(kind!=='Gunner'&&!early)return done(a)
  stats.at??=last
  if(!target||!a.fire||t-target.t>48)return done(a)
  stats.seen++
  const mode=maxGap>=5?'burst':half&&gaps>3?'half':gaps>=2?'uneven':'regular'
  const q=p.early&&kind!=='Gunner'?p.early[mode]:p.routes?p.routes[mode]:p
  if(!q||q.keep)return done(a)
  const delay=q.delay??(half?(s.c.offset===2?2.5:4.5):maxGap>=5?7:5)
  const list=slots(s,{fixed:delay,sharp:1,width:q.width??1.7,center:q.center??1.3})
  const first=list[0]
  let w=0,g=0,h=0
  for(const b of list){
   if(Math.abs(b.g-first.g)>1)continue
   const v=b===first?1:q.mix*b.weight/first.weight
   w+=v;g+=v*b.g;h+=v*b.h
  }
  g/=w;h/=w
  const rx=target.x-x,ry=target.y-y,d=Math.hypot(rx,ry)
  const eta=Math.min(16,t-target.t)+h+q.lead*Math.max(0,d-110)/18
  const dx=clamp(target.x+target.vx*eta,edge)-x-ux*(h-1)
  const dy=clamp(target.y+target.vy*eta,edge)-y-uy*(h-1)
  wing??=Math.sign(rx*target.vy-ry*target.vx)||1
  const sign=q.side===0?(Math.floor(t/8)%2?1:-1):q.side*wing
  const angle=Math.atan2(dy,dx)+sign*g*Math.PI/12
  stats.changes++;stats.first??=last
  return done({...a,aimX:.55*Math.cos(angle),aimY:.55*960/540*Math.sin(angle)})
 }
 act.sample=()=>stats
 return act
}
