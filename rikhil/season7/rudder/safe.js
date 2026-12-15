// Post-selection confirmation. All games use starts disjoint from the
// earlier audit, and the two Rudder decisions share a common prefix.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {roster} from '../equinox/recipe.js'
import {modes} from '../polar/bench.js'
import {variants} from './fit.js'
import {schedule,play} from './game.js'
import {summarizePairs} from './verify.js'
import {arms} from './search.js'
import {interval} from '../stats.js'

const primary=read('season7/rudder/local.json')
const safe={...primary,sampled:arms.Keep}
save('season7/rudder/safe.json',safe)
const enemies={Triplet:roster.Triplet,...read('season7/rudder/challenge.json').challengers,...variants(1758600000,8)}
const n=Number(process.argv[2]||6)
assert.ok(n<=250)
const records={Windrose:[],Rudder:[],Safe:[]}
const usage={jobs:0,ticks:0}
let mode
for(const q of schedule(1759000000,n,enemies,Object.keys(modes))){
 if(q.condition!==mode){mode=q.condition;console.log(mode,usage.jobs)}
 const run=p=>{
  const g=play(q,enemies[q.enemy],p)
  usage.jobs++;usage.ticks+=g.ticks
  return g
 }
 const a=run(arms.Keep),b=run(primary)
 assert.equal(a.id,b.id)
 assert.equal(a.at,b.at)
 // Before first recognition, no strategy has changed an action. Reuse the
 // corresponding rollout and directly replay every 16th seed as a check.
 const c=a.id==='sampled'?a:b
 if(q.seed%16===0)assert.deepEqual(c,run(safe))
 records.Windrose.push(a)
 records.Rudder.push(b)
 records.Safe.push(c)
}
const combined={Windrose:records.Windrose,Rudder:records.Safe}
const stats=summarizePairs(combined)
const extra={}
for(const [k,mask] of Object.entries({new:g=>g.enemy.startsWith('V'),hard:g=>g.enemy.startsWith('Counter')})){
 const subset=Object.fromEntries(Object.entries(combined).map(([key,rows])=>[key,rows.filter(mask)]))
 extra[k]=summarizePairs(subset).all
}
const observed={}
for(const id of ['regular','irregular','sampled',null]){
 const subset=Object.fromEntries(Object.entries(records).map(([k,gs])=>[k,gs.filter(g=>g.id===id)]))
 if(!subset.Safe.length)continue
 const {Windrose,Rudder,Safe}=subset
 observed[id??'unrecognized']={
   primary:summarizePairs({Windrose,Rudder}).all,
   safe:summarizePairs({Windrose,Rudder:Safe}).all,
   vsPrimary:interval(Safe,Rudder,4000,1750000000)
 }
}
const vsPrimary=interval(records.Safe,records.Rudder,4000,1750000000)
save('runs/s7/rudder-safe.json',records)
save('season7/rudder/confirmation.json',{n,usage,stats,extra,observed,vsPrimary})
console.log(usage,stats.all,vsPrimary)
