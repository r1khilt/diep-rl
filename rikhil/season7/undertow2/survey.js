import {save} from '../../season6/common.js'
import {path,training,play,schedule} from './game.js'
import {classify} from '../surge/breach.js'
const rows=[]
for(const job of schedule(training,1795500000,2)){
 const tape={frames:[]},g=play(job,training,null,tape)
 const detector=classify(),bins=Array.from({length:5},()=>[0,0,0,0])
 let at=null,hp=1
 for(const f of tape.frames){
   if(detector(f)==='Gunner')at??=f.tick
   const b=f.entities.find(q=>q.color===15&&q.sides===1&&q.radius===34)
   const d=b?Math.hypot(b.x,b.y):Infinity
   const traps=f.entities.filter(q=>q.color===15&&q.sides===3&&q.radius===15)
   const i=d<180?0:d<360?1:d<550?2:d<Infinity?3:4
   const a=bins[i]
   a[0]++;a[1]+=Math.max(0,hp-f.healthFraction)
   a[2]+=+(traps.some(q=>Math.hypot(q.x,q.y)<100))
   a[3]+=+(!!b&&traps.some(q=>Math.abs(q.x*b.y-q.y*b.x)/d<48&&q.x*b.x+q.y*b.y>0&&Math.hypot(q.x,q.y)<d))
   hp=f.healthFraction
 }
 rows.push({...job,...g,at,bins})
 if(rows.length%12===0)save(path('survey'),rows)
}
