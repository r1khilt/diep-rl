import assert from 'node:assert/strict'
import test from 'node:test'
import {digest} from '../season7/matched.js'
import {read} from '../season6/common.js'
import {plan} from '../season7/polar/bench.js'
import {validatePrefix,local} from '../season7/polar/local.js'
import {panels} from '../season7/kepler/phase.js'

test('A partial local evaluation must form a complete ordered prefix including unmatched last arms',()=>{
  const c=panels.broader,q=read('season7/kepler/broader.json')
  const tasks=plan(c)
  assert.equal(q.hash,digest(c))
  for(const n of [0,1,2,3,5,32,63,64]){
    const ids=Object.keys(c.players)
    const records=Object.fromEntries(ids.map((id,i)=>[id,q.records[id].slice(0,Math.max(0,Math.ceil((n-i)/ids.length)))]))
    const ticks=Object.values(records).flat().reduce((s,row)=>s+row[1],0)
    const prefix={hash:q.hash,done:false,records,usage:{ticks,jobs:n,workers:1,ms:10}}
    assert.equal(validatePrefix(c,prefix,tasks),prefix)
    assert.throws(()=>validatePrefix(c,{...prefix,hash:'other'},tasks))
    assert.throws(()=>validatePrefix(c,{...prefix,usage:{...prefix.usage,ticks:ticks+1}},tasks))
    prefix.records.Lumen.push(q.records.Lumen[0])
    assert.throws(()=>validatePrefix(c,prefix,tasks))
  }
  assert.throws(()=>local(c,'runs/s7/../overwrite.json'))
  assert.throws(()=>local(c,'runs/s7/eval.json',Infinity))
})
