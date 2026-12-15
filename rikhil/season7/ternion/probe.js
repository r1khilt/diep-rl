import {game} from '../lagoon/game.js'
import {gauge} from '../knot/gauge.js'
import {Lumen,primary,feeds,save,schedule} from './setup.js'
const rows=[]
for(const task of schedule(1797900000,1,feeds,primary)){
 const track=gauge(),trace=[]
 let gate=null,next=0
 const g=game(Lumen,primary[task.enemy],task,base=>f=>{
   const a=base(f)
   if(!f?.alive)return a
   const q=track(f)
   if(q?.confirmed&&q.accepted>=3&&q.level<=2.35)gate??=f.tick
   if(f.tick>=next){
     const b=f.entities.find(o=>!o.self&&o.color===15&&o.sides===1&&o.radius===34)
     const d=b?Math.hypot(b.x,b.y):null
     trace.push([f.tick,f.healthFraction,d===null?null:Math.round(d),q?.level,Math.round(Math.hypot(f.gridX,f.gridY))])
     next=f.tick+80
   }
   return a
 })
 rows.push([task,g,gate,trace])
 if(rows.length%16===0)save('probe',rows)
}
