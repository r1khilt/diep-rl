// Rebuild the pre-switch decisions from their actual three continuations.
// The other pilots start issuing commands only after the common prefix.
import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {file,specs,schedule} from './run.js'
import {pilots} from './field.js'
import {choose} from './index.js'

export function panel(id){
  assert.ok(['fixed','fresh'].includes(id))
  const [bench,seed,conditions,n]=specs[id]
  const q=read(file(id)),model=read(file('local'))
  const [Haven2,Equinox,Kestrel]=pilots
  const players={Haven2,Equinox,Kestrel,Council:model,Relaxed:{...model,threshold:-.02}}
  assert.deepEqual(q.config,{seed,conditions,n,enemies:Object.keys(bench),ids:[0,1,2]})
  const tasks=schedule(q.config)
  assert.equal(tasks.length,q.rows.length)
  const games={}
  for(const [i,k] of Object.keys(players).entries())games[k]=q.rows.map(({x,g},j)=>{
    const pick=i<3?i:x?choose(players[k],x):0
    const [result,ticks,a,b]=g[pick]
    assert.equal(result,+(a>0)-+(b>0))
    return {...tasks[j],result,ticks,pick,tank:bench[tasks[j].enemy].build.tank}
  })
  return {spec:{seed,conditions,n,bench,players},games}
}
