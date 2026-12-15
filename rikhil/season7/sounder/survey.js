import {save} from '../../season6/common.js'
import {path,training,schedule,play} from './game.js'
const rows=[]
for(const job of schedule(training,1795000000,6,['sampled','far'])){
 const tape={frames:[]}
 const g=play(job,training,null,tape)
 const row={...job,...g}
 for(const f of tape.frames){
   const obs=f.entities.filter(o=>!o.self&&o.color===15)
   if(obs.some(o=>o.radius===31&&o.sides===4)){
     row.body=f.tick;row.hpAtBody=f.healthFraction;break
   }
   const minions=obs.filter(o=>o.radius===17&&o.sides===1)
   if(minions.length)row.first??=f.tick
   if(minions.length>=2)row.pair??=f.tick
   if(minions.length&&obs.some(o=>o.radius===9&&o.sides===1))row.combined??=f.tick
 }
 rows.push(row)
 if(rows.length%16===0)save(path('survey'),rows)
}
