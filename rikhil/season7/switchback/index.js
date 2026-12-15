import {createTurnstile} from '../turnstile/index.js'
import {calibrator} from '../phase/lock.js'

export function category(clock){
 if(clock.half)return 'sampled'
 if(clock.jitter)return 'irregular'
 return clock.offset===2?'regular':'shifted'
}
// Both branches run on the same delivered camera. Only movement is overridden.
export function createSwitchback(p,side,base){
 let raw,last,out,first,id
 const clock=calibrator(),stats={decision:null,overrides:0}
 const keep=()=>raw
 const normal=createTurnstile(p.tactics,side,keep)
 const late=createTurnstile(Object.fromEntries(Object.entries(p.tactics).map(([k,q])=>[k,{...q,delay:q.delay+p.extra}])),side,keep)
 const act=f=>{
   if(!f?.alive)return base(f)
   if(f.tick===last)return out
   last=f.tick
   const t=last-(first??=last)
   raw=base(f)
   const a=normal(f),b=late(f)
   if(id===undefined){
     const shots=f.entities.filter(o=>!o.self&&o.color===2&&o.sides===1&&(o.radius===10||o.radius===14)&&o.x**2+o.y**2<71**2)
     const state=clock.observe(t,shots)
     if(a!==raw){
       const {kind}=normal.sample()
       const key=kind+'-'+category(state)
       stats.decision={key,t}
       id=p.fixed??p.rules[key]??0
       if(![0,1,2].includes(id))throw Error('Invalid Switchback action')
     }
   }
   out=id===1?a:id===2?b:raw
   if(out!==raw)stats.overrides++
   return out
 }
 act.sample=()=>stats
 return act
}
