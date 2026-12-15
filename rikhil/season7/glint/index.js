import {z} from '../builds.js'
import {lagFilter} from '../drift/filter.js'
import {timing} from '../swell/clock.js'
import {geometry} from '../squint/vision.js'
import {compile} from '../intercept/network.js'
import {tracker} from './source.js'
import {decide,defaults} from './policy.js'

import {recorder,slot} from '../lens/index.js'
import {encode} from '../lens/source.js'
export function createGlint({build,glint:p},side,base){
 if(build.tank!==42||build.stats.join()!=='0,7,7,7,7,3,2,0')throw Error('Expected Aurora')
 if(!['record','learned','coast'].includes(p.mode))throw Error('Invalid Glint mode')
 p={...defaults,...p}
 const edge=side*z/2,lag=lagFilter(),clock=timing(),watch=tracker(edge,1,p)
 const log=p.mode==='record'?recorder():null,crop=log&&tracker(edge,.65,p)
 const net=p.mode==='learned'?compile(p.net):null
 const previous=[]
 let last,command,active=0,changed=0,hidden=0
 const act=f=>{
   if(!f?.alive)return base(f)
   if(last===f.tick)return command
   last=f.tick
   const a=base(f),l=lag.observe(f),{t}=l,c=clock.observe(f,t),s=watch(f,t)
   const masked=crop&&crop(f,t),when=slot(l,c)
   log?.observe(f,t)
   function predict(q,kind){
     if(!q)return
     q.ux=l.ux;q.uy=l.uy
     if(!when||t<10||!a.fire||q.d<110||q.d>1040)return
     const geo=geometry(q,when,a,edge,previous)
     geo.scale=3+.95*(geo.h-9*(1-.9**geo.h))+.55*Math.min(35,q.age)
     const input=encode(q,geo,edge)
     active++
     if(kind)hidden++
     if(log)log.add(t,geo,input,kind)
     else return {geo,probs:net?.(input)}
   }
   const shot=predict(s,s?.age?1:0)
   if(log&&masked?.age&&s&&!s.age)predict(masked,2)
   const out=!log&&s&&t>=10?decide(s,a,shot,l,p):a
   if(out!==a)changed++
   const m=Math.hypot(out.dx,out.dy)||1
   previous.unshift({t,dx:out.dx/m,dy:out.dy/m})
   if(previous.length>18)previous.pop()
   return command=clock.remember(t,lag.remember(l,out))
 }
 if(log||p.collect)act.sample=()=>({active,hidden,changed,rows:log?.rows})
 return act
}
