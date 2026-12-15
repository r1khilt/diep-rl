import {createTide} from "./tide.js"
import {createEvade} from './evade.js'
import {classify} from '../surge/breach.js'
import {lagFilter,slots} from '../drift/filter.js'
import {z} from '../builds.js'
const clip=(x,d=1)=>Math.max(-d,Math.min(d,x))
export const defaults={gap:165,lead:12,hold:.25,slide:0,turn:42,tail:135,hidden:0,delay:5,aim:0,wait:0,radius:0}
export function createWeir(p,side,base){
 if(p.tide)return createTide(p,side,base)
 if(p.evade)return createEvade(p,side,base)
 const detect=classify(),edge=side*z/2,stats={kind:null,at:null,changed:0,near:0,hidden:0,closest:Infinity}
 const clock=lagFilter()
 let last,out,b,half=true,regular=true,q
 const act=f=>{
   if(!f?.alive)return base(f)
   if(last===f.tick)return out
   if(last!==undefined){if(f.tick-last!==1)regular=false;if(f.tick-last!==2)half=false}
   last=f.tick
   const a=base(f),kind=detect(f)
   const obs=p.clock?clock.observe(f):null
   if(obs)clock.remember(obs,a)
   const body=f.entities.find(o=>!o.self&&o.color===15&&o.radius===34&&o.sides===1)
   const {gridX:x,gridY:y,tick:t}=f
   if(body){
     const u=x+body.x,v=y+body.y,h=t-b?.t
     const k=h<=7?.55**h:0
     b={x:u,y:v,t,vx:k?k*b.vx+(1-k)*(u-b.x)/h:0,vy:k?k*b.vy+(1-k)*(v-b.y)/h:0}
   }
   if(!kind)return out=a
   stats.kind=kind;stats.at??=last
   if(body){
    const d=Math.hypot(body.x,body.y)
    stats.closest=Math.min(stats.closest,d)
    if(d<190)stats.near++
   }else stats.hidden++
   if(kind!=='Gunner'||!b)return out=a
   const age=t-b.t
   if(!q||p.adaptive){
     stats.regime=regular?'regular':half?'sampled':'irregular'
     q={...defaults,...(p[stats.regime]??p)}
   }
   if(q.keep||age>q.tail||t-stats.at<q.wait||(!age&&q.hidden))return out=a
   const h=q.lead+Math.min(age,22)
   const rx=clip(b.x+b.vx*h,edge)-x,ry=clip(b.y+b.vy*h,edge)-y,d=Math.max(1,Math.hypot(rx,ry))
   const nx=rx/d,ny=ry/d
   if(q.radius&&d<q.radius)return out=a
   const r=age?1:clip((d-q.gap)/95)
   const slide=q.slide*(Math.floor(t/q.turn)%2?1:-1)
   const axis=(u,b)=>Math.abs(u+q.hold*b)<.31?0:Math.sign(u+q.hold*b)
   const dx=q.still?a.dx:axis(r*nx-slide*ny,a.dx),dy=q.still?a.dy:axis(r*ny+slide*nx,a.dy)
   if(obs&&q.aim&&a.fire){
    const slot=slots(obs,{fixed:q.delay,width:q.width??1.2,center:q.center??1.3,sharp:1})[0]
    if(slot){
     const {h,g}=slot
     const ahead=h+Math.min(age,15)+q.aim*Math.max(0,d-135)/18
     const ax=clip(b.x+ahead*b.vx,edge)-x-obs.ux*(h-1)*q.self
     const ay=clip(b.y+ahead*b.vy,edge)-y-obs.uy*(h-1)*q.self
     const sign=Math.floor(t/8)%2?1:-1
     const angle=Math.atan2(ay,ax)+sign*g*Math.PI/12*q.stack
     stats.changed++
     return out={...a,dx,dy,aimX:.55*Math.cos(angle),aimY:.55*960/540*Math.sin(angle)}
    }
   }
   if(dx===a.dx&&dy===a.dy)return out=a
   stats.changed++
   return out={...a,dx,dy}
 }
 act.sample=()=>stats
 return act
}
