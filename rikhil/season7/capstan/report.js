import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {trials} from './recipe.js'
import {check} from '../polar/bench.js'
import {table,brief} from '../polar/paired.js'

export const questions={
  isolate:[['Timing','Orrery'],['Pursuit','Orrery'],['Capstan','Orrery'],['Capstan','Timing'],['Capstan','Pursuit']],
  timing:[['Capstan','Orrery']],
  scale:[['Fresh','Orrery'],['Fresh','Table'],['Fresh','Mean']],
  stress:[['Fresh','Orrery']],
  cross:[['Capstan','Orrery'],['Fresh','Orrery'],['Scaled','Orrery'],['Scaled','Capstan']],
  field:[['Scaled','Orrery']]
}
export function analyze(id,q){
  assert.ok(Object.hasOwn(questions,id))
  const c=trials[id],rows=check(c,q)
  const reports=questions[id].map(([after,base])=>{
    const filter=f=>table(rows[after].filter(f),rows[base].filter(f),c.seed)
    const whole=filter(()=>true)
    const groups=key=>Object.fromEntries([...new Set(rows[after].map(r=>r[key]))]
      .map(k=>[k,filter(g=>g[key]===k)]))
    return {after,base,whole,classes:groups('tank'),conditions:groups('condition')}
  })
  return {hash:q.hash,usage:q.usage,reports}
}
export function result(ids){
  return Object.fromEntries(ids.map(id=>[id,analyze(id,read('season7/capstan/'+id+'.json'))]))
}
if(import.meta.main){
  const keys=process.argv.slice(2)
  const report=result(keys.length?keys:Object.keys(questions))
  for(const [k,v] of Object.entries(report)){
    console.log(k)
    for(const q of v.reports)brief(q)
  }
  save('runs/s7/capstan-summary.json',report)
}
