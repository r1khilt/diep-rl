import {createTrim,apply} from '../trim/index.js'
import {sensor} from '../sextant/sense.js'
import {lagFilter} from '../drift/filter.js'
import {z} from '../builds.js'
import {observe,detector} from './detect.js'

export function createTack(p,side,base,trim){
 const detect=detector(p.detector)
 const track=sensor(side*z/2),timing=lagFilter()
 const stats={at:null,first:null,changes:0,visits:0}
 let last,out,plain,heat=0,health=1,regular=true,half=true
 const rapid=createTrim(trim,side,f=>plain=base(f),5)
 const act=f=>{
   if(!f?.alive)return base(f)
   if(f.tick===last)return out
   if(last!==undefined){
    if(f.tick-last!==1)regular=false
    if(f.tick-last!==2)half=false
   }
   last=f.tick
   const a=rapid(f)
   if(stats.at===null&&detect(last,observe(f,p.detector.inward)))stats.at=last
   const l=timing.observe(f),s=track(f,l)
   heat=heat*.95**l.dt+Math.max(0,health-f.healthFraction)
   health=f.healthFraction
   const finish=q=>{
     if(q.dx!==a.dx||q.dy!==a.dy||q.aimX!==a.aimX||q.aimY!==a.aimY){
      stats.changes++
      stats.first??=last
     }
     return out=timing.remember(l,q)
   }
   if(stats.at===null||last<72)return finish(a)
   const q=p.routes?p.routes[regular?'regular':half?'half':'mixed']:p
   if(!q||q.keep)return finish(a)
   stats.visits++
   if(last<q.wait)return finish(plain)
   if(q.resume)return finish(a)
   if(q.period&&(last-q.wait)%q.period>=q.on)return finish(plain)
   const code=last>=q.turn?q.late:q.code
   return finish(apply(code,s,l,plain,5,heat))
 }
 act.report=()=>stats
 return act
}
