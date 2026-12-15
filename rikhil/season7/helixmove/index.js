import {decide} from './critic.js'
import {probe} from './probe.js'
import {camera,options,dirs} from './sense.js'
import {z} from '../builds.js'

export function createHelix(weights,side,base){
 const p=weights.helix
 if(p.probe)return probe(weights,side,base)
 const watch=camera(),edge=side*z/2
 let first,last,command,log,start=-Infinity,next=p.start,choice,changes=0,windows=0,used=0
 const act=f=>{
   if(!f?.alive)return base(f)
   if(f.tick===last)return command
   last=f.tick
   const t=f.tick-(first??=f.tick),a=base(f),s=watch(f,t)
   if(t>=next&&(p.period||t<next+40)&&s&&(!p.health||s.hp<p.health)){
     const {features,choices}=options(s,a,edge)
     const id=p.net?decide(p.net,features,p.threshold):p.id
     windows++;if(id)used++
     choice=id?dirs[choices[id]]:null
     start=t;next=p.period?t+p.period:Infinity
     log={features,choices,t}
   }
   if(choice&&t-start<8&&(a.dx!==choice.dx||a.dy!==choice.dy)){
     changes++
     return command={...a,dx:choice.dx,dy:choice.dy}
   }
   return command=a
 }
 act.sample=()=>({log,changes,windows,used})
 return act
}
