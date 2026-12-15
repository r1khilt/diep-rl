// Check the gate against every other public Wild first-wave class.
// No challenger movement is enabled. A false positive is any latched cue.
import {read,save,count} from '../../season6/common.js'
import {match,plan,enemies} from './trials.js'
const rows=[]
for(const [id,w] of Object.entries(read('season7/wild/first-wave.json').roster)){
 if([32,44].includes(+id))continue
 const enemy='Wild'+id
 enemies[enemy]=w
 for(const mode of ['center','burst']){
   const jobs=plan(1468003000+rows.length,1,enemy,mode)
   for(const q of jobs){
     const {seed,seat,enemy,mode,ticks,kind}=match(q,{},1500)
     rows.push({seed,seat,enemy,mode,ticks,kind})
   }
 }
}
const report={games:rows.length,ticks:count(rows).ticks,detected:rows.filter(r=>r.kind),rows}
console.log(report.games,report.ticks,report.detected)
save('runs/s7/surge-audit.json',report)
