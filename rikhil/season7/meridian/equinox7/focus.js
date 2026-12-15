import {clock} from '../../kittiwake/clock.js'
import {optimize} from '../../kittiwake/index.js'
import {tracker} from './tracker.js'
import {z} from '../../builds.js'
import strict from '../../kittiwake/strict.json' with {type:'json'}
export function focus(base,side,{lead=.55,stay=.13,spin=0}){
 const timer=clock(),sense=tracker(true),edge=side*z/2
 const rule={...strict.routes.sampled,lead,stay,spin}
 let last,out,changes=0
 const act=f=>{
   if(!f?.alive)return base(f)
   if(last===f.tick)return out
   last=f.tick
   const a=base(f),s=sense(f),l=timer.observe(f)
   if(s?.family!=='factory'||l.c.points<4||s.t-s.body.t>12||!a.fire)return out=timer.remember(l,a)
   const weights=new Float64Array(15)
   if(l.irregular)weights.set(l.mass.slice(2))
   else if(l.c.offset>=2&&l.c.offset<=16)weights[l.c.offset-2]=1
   else return out=timer.remember(l,a)
   const b=optimize(rule,l,s.body,a,edge,weights,{shift:true},7)
   if(b!==a)changes++
   return out=timer.remember(l,b)
 }
 act.usage=()=>changes
 return act
}
