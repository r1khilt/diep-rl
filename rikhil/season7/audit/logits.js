import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {loadNet} from '../../versus/booster.js'
const obs=read('runs/s7/audit-observations.json'),expected=read('runs/s7/audit-logits.json')
const net=loadNet('runs/s7/final-boost')
let err=0,actions=0
assert.equal(obs.length,expected.length)
const top=x=>x.indexOf(Math.max(...x))
for(const [i,x] of obs.entries()){
  const row=expected[i]
  const js=net.logits(x).flatMap(v=>Array.from(v))
  assert.equal(js.length,row.length)
  js.forEach((v,k)=>err=Math.max(err,Math.abs(v-row[k])))
  const pred=net.act(x)
  assert.deepEqual(pred,[top(row.slice(0,9)),top(row.slice(9,33)),top(row.slice(33))])
  actions+=3
}
assert.ok(err<.0001)
console.log('Matched argmax decisions',actions,'max abs logit error',err)
