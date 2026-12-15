import {child} from './run.js'
import {rank} from './evolve.js'
import {validate} from './fit.js'
import {field} from './finalists.js'
import {summarize,compare} from './measure.js'
import {spread} from './open.js'
import assert from 'node:assert/strict'
const get=k=>child('kitehawk/'+k)
const same=(a,b)=>assert.equal(JSON.stringify(a)===JSON.stringify(b),true,'Mismatch while reconstructing published output')
export function replay(){
 let games=0,ticks=0,ms=0
 const count=u=>{games+=u.jobs;ticks+=u.ticks;ms+=u.ms}
 const check=q=>{
   const {players,data,ranking}=q
   assert.equal(data.usage.jobs,data.n*2*data.conditions.length*data.enemies.length*Object.keys(data.rows).length)
   if(ranking)same(rank(data,players),ranking)
   count(data.usage)
 }
 for(const key of ['open','probe'])check({data:get(key)})
 for(const key of ['evolve','locked'])for(const q of get(key).rounds)check(q)
 for(const key of ['pick','promote','spacing','finalists'])check(get(key))
 for(const key of ['branch','late']){
   const q=get(key),{rows,usage}=get(key+'-rows')
   const fit=validate(rows)
   same(fit.out,q.out)
   same(fit.model,q.policy.kitehawk.route.model)
   same(fit.fixed,q.fixed)
   assert.equal(usage.jobs,rows.length*rows[0].games.length)
   count(usage)
 }
 const f=get('finalists')
 same(field(get('promote'),get('late'),get('spacing'),get('locked').rounds.slice(18)),f.players)
 same(f.players[f.ranking.find(q=>f.players[q.id].kitehawk).id],get('local'))
 for(const key of ['primary','controls']){
   const q=get(key)
   check(q)
   same(q.players.Kitehawk,get('local'))
   const report=summarize(q.data)
   if(key==='primary')for(const id of Object.keys(report)){
     report[id].fresh=compare(q.data,id,x=>!(x.enemy in spread))
     report[id].familiar=compare(q.data,id,x=>x.enemy in spread)
   }
   same(q.report,report)
 }
 return {games,ticks,workerMilliseconds:ms}
}
if(import.meta.main)console.log(replay())
