import {clock} from '../kittiwake/clock.js'
import {optimize} from '../kittiwake/index.js'
import {narrow} from '../kittiwake/narrow.js'
import {z} from '../builds.js'
import {forecast} from '../monsoon/index.js'
import frozen from '../kittiwake/strict.json' with {type:'json'}

// On a perfectly regular two-tick frame stream, a command can own two
// adjacent source ticks. Infer their phase from observed muzzle pairs.
export function align(config,side){
 const timer=clock(),gate=narrow(),edge=side*z/2
 const rule={...frozen.routes.sampled,...config.rule}
 const model=config.monsoon&&forecast(config.monsoon,side)
 let target,s,ok,offset,prior,stable=0
 const weights=new Float64Array(15)
 const observe=f=>{
   s=timer.observe(f)
   model?.observe(f)
   const body=f.entities.find(o=>!o.self&&o.color===15&&o.sides===1&&o.radius===34)
   if(body){
     const x=s.x+body.x,y=s.y+body.y,h=s.t-target?.t,k=h<=8?.68**h:0
     target={x,y,t:s.t,u:k?k*target.u+(1-k)*(x-target.x)/h:0,v:k?k*target.v+(1-k)*(y-target.y)/h:0}
   }
   offset=s.c.offset
   stable=offset===prior?stable+1:1
   prior=offset
   ok=gate(f)&&s.half&&s.c.points>=4&&s.t>=36&&stable>=4&&target&&s.t-target.t<=18
 }
 return {
   observe,
   offset:()=>offset,
   remember:a=>timer.remember(s,a),
   propose(a){
     if(!ok||!a.fire||offset<(config.minOffset??2)||offset>13)return a
     const prediction=model?.proposal(offset)
     if(config.odd){
      if(!(offset%2)||offset>config.maxOffset||stable<config.stable)return a
      if(offset>config.fixedUntil&&!prediction?.exact)return optimize(rule,s,target,a,edge,s.mass.slice(2),prediction)
     }
     weights.fill(0)
     weights[offset-2]=weights[offset-1]=1
     return optimize(rule,s,target,a,edge,weights,prediction)
   }
 }
}
