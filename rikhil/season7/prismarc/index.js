import {route as foil} from '../foil/index.js'
import {route as swash} from '../swash/index.js'
import {split} from '../stride/index.js'
import {cross} from './cross.js'
import {fan} from './fan.js'
export {fan}

export function createPrismArc(p,side,base,create){
 const watch=fan(),prefix=[]
 let last,action,expert,first,irregular=false,half=true
 const stats={at:null,id:null}
 const act=f=>{
   if(!f?.alive)return {}
   if(f.tick===last)return action
   if(expert){last=f.tick;return action=expert(f)}
   if(last!==undefined){
     if(last+1!==f.tick)irregular=true
     if(last+2!==f.tick)half=false
   }
   last=f.tick
   const t=last-(first??=last)
   if(stats.id===null&&watch(f)&&t>=24){
     const key=irregular?(half&&p.rules.half?'half':'gaps'):'regular'
     const id=p.fixed??(p.swash&&key==='half'?swash(p.swash,prefix,f,side):
       p.foil&&key==='regular'?foil(p.foil,prefix,f,side):p.rules[key])
     stats.at=t;stats.id=id
     if(id!=='Keep'){
       const w=p.experts[id]
       if(w.cross){
         expert=cross(w.cross,base)
         return action=expert(f)
       }
       expert=p.stride&&key==='regular'?split(p.stride,w,p.experts.Gyrehalf,side,create):create(w,side)
       for(const frame of prefix)expert(frame)
       prefix.length=0
       return action=expert(f)
     }
   }
   if(stats.id===null){
     prefix.push(f)
     if(prefix.length>64)prefix.shift()
   }
   return action=base(f)
 }
 act.sample=()=>stats
 return act
}
