import net from './network.json' with {type:'json'}
import prior from '../kittiwake/strict.json' with {type:'json'}
import {tracker} from './track.js'
import {compile,position} from './network.js'
import {clock} from '../kittiwake/clock.js'
import {predict} from '../kittiwake/tree.js'
import {optimize} from '../kittiwake/index.js'
import {accel} from '../builds.js'
const speed=10*accel(0)
const cap=(x,r)=>Math.max(-r,Math.min(r,x))
const dirs=Array.from({length:9},(_,i)=>{
 const dx=i%3-1,dy=Math.floor(i/3)-1,n=Math.hypot(dx,dy)||1
 return {dx,dy,u:dx/n,v:dy/n}
})
// Distinguish control that recovers the vertical field of view from
// steering directly towards a body which may be moving across the screen.
function restore(s,a,project,policy,spin){
 const b=project(30)
 const horizons=[10,18,26].map(t=>{
   const coast=9*(1-.9**t),q=t-5
   return {t,x:s.x+s.ux*coast,y:s.y+s.uy*coast,m:speed*(q-9*(1-.9**q))}
 })
 let best=Infinity,choice
 for(const dir of dirs){
   const tail=horizons[2]
   const px=tail.x+dir.u*tail.m,py=tail.y+dir.v*tail.m
   const rx=b.x-px,ry=b.y-py
   const wall=Math.max(0,Math.abs(px)-s.edge+45,Math.abs(py)-s.edge+45)
   const zone=Math.max(0,Math.abs(ry)-415)
   const d=Math.hypot(rx,ry)
   let cost=.6*d+zone+wall*2-12*(dir.dx*a.dx+dir.dy*a.dy)
   if(policy===2){
     const across=(dir.v*rx-dir.u*ry)/Math.max(1,d)
     cost-=spin*across*58
   }
   for(const q of s.shots){
     let risk=0
     for(const {t,x,y,m} of horizons){
       const k=Math.min(1,16/q.speed),h=t*k+(1-k)*9*(1-.9**t)
       const dist=(q.x+q.u*h-x-m*dir.u)**2+(q.y+q.v*h-y-m*dir.v)**2
       risk=Math.max(risk,Math.max(0,1-dist/76**2))
     }
     cost+=risk*65
   }
   if(cost<best){choice=dir;best=cost}
 }
 return {...a,dx:choice.dx,dy:choice.dy}
}

export function createUndertow(config,side,pilot){
 const track=tracker(side),timer=clock(),step=config.linear?null:compile(net)
 const stats={active:0,hidden:0,aimed:0,moved:0}
 let last,out
 const act=f=>{
   if(!f?.alive)return pilot(f)
   if(last===f.tick)return out
   last=f.tick
   const base=pilot(f),s=track(f),l=timer.observe(f),pred=step?.(s)
   const finish=a=>out=timer.remember(l,a)
   if(!base.fire||s.kind!=='Gunner'||s.gaps<2||l.c.points<3||!s.known&&!s.shots.length)return finish(base)
   if(config.onlyHidden&&s.seen||config.onlyGaps&&l.half)return finish(base)
   const project=h=>pred?position(s,pred,h):{
     x:cap(s.a+Math.min(30,s.age+h)*s.u,s.edge),y:cap(s.b+Math.min(30,s.age+h)*s.v,s.edge)}
   const b=project(0),d=Math.hypot(b.x-s.x,b.y-s.y)
   if(d<120||d>1320)return finish(base)
   stats.active++
   if(!s.seen)stats.hidden++
   let a=base
   if(config.aim){
     const weights=config.tree?predict(prior.tree,l.context):l.mass.slice(2)
     const p={spin:0,stay:.06,min:.045,noise:s.seen?1.2:2.6,center:1.55,lead:1}
     a=optimize(p,l,{...b,t:l.t,u:0,v:0},a,s.edge,weights,{project,shift:true})
   }
   if(config.move&&(!s.seen||Math.abs(b.y-s.y)>465)){
     const spin=Math.floor(s.t/64)%2?1:-1
     a=restore(s,a,project,config.move,spin)
   }
   stats.moved+=+(a.dx!==base.dx||a.dy!==base.dy)
   stats.aimed+=+(a.aimX!==base.aimX||a.aimY!==base.aimY)
   return finish(a)
 }
 act.stats=stats
 return act
}

export function createUndertow2({build,pilot,undertow2},side,create){
 if(!pilot?.arc||pilot.undertow2||build?.tank!==42||pilot.build?.tank!==42||
    build.stats.join()!=='0,7,7,7,5,4,3,0'||pilot.build.stats.join()!==build.stats.join()||
    !Number.isFinite(side)||side<=0||!undertow2||typeof undertow2!=='object'||
    (!undertow2.aim&&!undertow2.move)||Object.keys(undertow2).some(k=>!['aim','move','linear','tree','onlyHidden','onlyGaps'].includes(k)))
   throw Error('Expected a Vortex pilot and Undertow2 configuration')
 return createUndertow(undertow2,side,create(pilot,side))
}
