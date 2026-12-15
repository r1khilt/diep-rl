import {cross} from './cross.js'
import {shot} from '../phase/lock.js'

// Require at least two different fan widths and a center projectile at
// the rival's observed location. Differing angles reject parallel gun pairs.
export function fan(){
 let center=-Infinity,seen=Array(6).fill(-Infinity)
 return f=>{
   const b=f.entities.find(q=>q.color===15&&!q.self&&q.sides===1&&q.radius===34)
   if(!b)return false
   const row=[]
   for(const q of f.entities){
    if(q.self||q.color!==15||q.sides!==1||![10,14].includes(q.radius))continue
    const x=q.x-b.x,y=q.y-b.y,r=x*x+y*y
    if(r>=40**2&&r<=78**2){
     if(q.radius===14)center=f.tick
     else row.push({x,y,radius:10})
    }
   }
   const s=shot(row)
   if(s?.group)seen[s.group]=f.tick
   return f.tick-center<=60&&seen.filter(x=>f.tick-x<=60).length>=2
 }
}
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
     const id=p.fixed??p.rules[key]
     stats.at=t;stats.id=id
     if(id!=='Keep'){
       const w=p.experts[id]
       if(w.cross){
         expert=cross(w.cross,base)
         return action=expert(f)
       }
       expert=create(w,side)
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
