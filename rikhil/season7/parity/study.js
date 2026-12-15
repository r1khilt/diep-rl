import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {paired} from './pair.js'
import {delayed} from './delay.js'

const lineup=['models/kestrel.json','models/orbit.json','models/atlas.json','season7/citadel/adaptive.json']
for(const file of lineup){
  const weights=read(file),rows=[]
  for(let seed=910000001;seed<=910000004;seed++){
    const row=paired(seed,weights,150)
    assert.deepEqual(row.first,{},file+' seed '+seed+' diverged')
    rows.push(row)
  }
  console.log(file,{frames:rows.reduce((n,r)=>n+2*r.checks,0),knockouts:rows.filter(r=>r.finished).length})
}
for(const [i,v] of [[0,0],[2,0],[0,2],[2,3]]){
  console.log({inputTicks:i,viewTicks:v,...delayed(911000001,read(lineup[0]),i,v)})
}
