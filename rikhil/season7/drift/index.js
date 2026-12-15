import {source} from '../lookout/index.js'
import {recognize} from '../pulse/index.js'
import {z} from '../builds.js'
import {rad} from '../breakwater/fan.js'
import {lagFilter,slots} from './filter.js'
import {dodge} from './dodge.js'

const clip=(v,r=1)=>Math.max(-r,Math.min(r,v))
export const defaults={gap:90,drive:3,orbit:.1,turn:37,lock:0,bias:.5,guard:38,tail:60,range:710,
 lead:.42,extra:-1,self:1,stack:1,center:1.25,sharp:1,width:1.45,blend:.6,spin:8,
 move:1,aim:1,seek:1,min:4,wait:34,queue:.8,danger:0,margin:22}
export const mirror={...defaults,gap:310,orbit:.8,lock:.65,move:0,seek:0,stack:1.04}
const command=(x,y)=>{
 const m=Math.hypot(x,y)||1
 return {dx:Math.abs(x)<.3827*m?0:Math.sign(x),dy:Math.abs(y)<.3827*m?0:Math.sign(y)}
}

export function aim(s,q,p,a,edge){
 const {x,y,t,ux,uy}=s,{vx,vy,d}=q
 const choices=slots(s,p)
 if(!choices.length)return a
 const spin=Math.floor(t/p.spin)%2?1:-1
 let mass=0,mx=0,my=0
 // A command that survives a gap may feed one of two adjacent groups.
 // Blend their bearings most at close range, where either can still land.
 for(const [i,{g,h,weight}] of choices.entries()){
   if(i&&weight<.04*choices[0].weight)break
   const lead=h+p.extra+p.lead*Math.max(0,(d-155+4*g)/(41*z))
   const tx=clip(q.x+vx*lead,edge)-x-ux*p.self*(h-1)
   const ty=clip(q.y+vy*lead,edge)-y-uy*p.self*(h-1)
   const angle=Math.atan2(ty,tx)+spin*g*rad*p.stack
   const ux1=Math.cos(angle),uy1=Math.sin(angle)
   const alignment=i?clip((ux1*mx+uy1*my)/mass):1
   if(i&&alignment<.84)continue
   const w=i?weight*p.blend*clip(380/d)*alignment**4:weight
   mx+=w*ux1;my+=w*uy1;mass+=w
 }
 const angle=Math.atan2(my,mx)
 return {...a,aimX:.55*Math.cos(angle),aimY:.55*960/540*Math.sin(angle),fire:true}
}

export function createDrift({build,drift},side,pilot){
 if(build.tank!==42||build.stats[1]!==7)throw Error('Drift requires full reload Spread Shot')
 const stream={...defaults,...drift.stream},fan={...mirror,...drift.fan}
 const route=dodge(build),filter=lagFilter(),isFan=recognize(),edge=side*z/2
 let last,action,body,mark,center=-Infinity,seen=-Infinity,good=0,trace
 const act=f=>{
   if(!f?.alive)return pilot(f)
   if(f.tick===last)return action
   last=f.tick
   const base=pilot(f),s=filter.observe(f),{t,x,y}=s
   const done=a=>action=filter.remember(s,route.remember(s,a))
   const spread=isFan(f,t)
   let target,other=false
   const shots=[]
   for(const o of f.entities){
     if(o.self||o.color!==15)continue
     if(o.sides!==1){other=true;continue}
     if(o.radius===34)target=o
     else if(o.radius===14)center=t
     else if(o.radius===10)shots.push(o)
     else if(o.radius>=18&&o.radius!==34)other=true
   }
   if(target){
     const a=x+target.x,b=y+target.y,h=body?t-body.t:100
     let vx=0,vy=0
     if(h<=10){
       const mix=1-.48**h
       vx=body.vx+mix*((a-body.x)/h-body.vx)
       vy=body.vy+mix*((b-body.y)/h-body.vy)
     }
     body={x:a,y:b,t,vx,vy}
   }
   if(!other&&shots.length>=stream.min&&t-center>stream.wait){
     if(++good>=3)seen=t
   }else good=Math.max(0,good-1)
   if(t-center<=stream.wait)seen=-Infinity
   if(!s.active)return done(base)
   const kind=spread?'fan':t-seen<stream.tail?'stream':null
   if(!kind||drift[kind]===false)return done(base)
   const p=spread?fan:stream
   if(!spread){
     const q=source(x,y,shots,p)
     if(q){
       const w=mark&&t-mark.t<35 ? .32 : 1
       mark={x:w*q.x+(1-w)*(mark?.x??0),y:w*q.y+(1-w)*(mark?.y??0),t}
     }
   }
   const age=body?t-body.t:Infinity,known=age<=p.guard
   const seek=mark&&t-mark.t<p.tail
   if((!known&&!seek)||(!target&&!p.seek))return done(base)
   const blend=known?(seek?clip(age/p.guard)*p.bias:0):1
   const vx=known?body.vx:0,vy=known?body.vy:0,h=Math.min(age,18)
   const tx=clip((1-blend)*((body?.x??0)+vx*h)+blend*(mark?.x??0),edge)
   const ty=clip((1-blend)*((body?.y??0)+vy*h)+blend*(mark?.y??0),edge)
   const d=Math.max(1,Math.hypot(tx-x,ty-y)),nx=(tx-x)/d,ny=(ty-y)/d
   let out=base
   if(p.move){
     const direction=Math.floor(t/p.turn)%2?1:-1
     const drive=target?p.drive*clip((d-p.gap)/105):2
     const slide=direction*(target?p.orbit:.45)
     const move=command(nx*drive-ny*slide+p.lock*base.dx-.35*(x/edge)**3,ny*drive+nx*slide+p.lock*base.dy-.35*(y/edge)**3)
     out={...base,...move}
   }
   const targetState={x:tx,y:ty,d,vx,vy}
   if(p.danger)out=route.choose(f,s,targetState,p,out)
   if(p.aim)out=aim(s,targetState,p,out,edge)
   if(drift.collect)trace={kind,t,mean:s.mean,matches:s.matches,group:slots(s,p)[0]?.g}
   return done(out)
 }
 if(drift.collect)act.pull=()=>{const r=trace;trace=undefined;return r}
 return act
}
