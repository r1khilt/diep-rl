import assert from 'node:assert/strict'
import {cloud} from './cloud.js'
const args=['harbor-check','925000000','1','5','4','4']
const written={}
function checkpoint(path,item){
  assert.ok(['runs/s7/harbor-check.json','runs/s7/harbor-check-best.json'].includes(path))
  written[path]=structuredClone(item)
}
const state=await cloud(args,checkpoint)
assert.equal(state.completed,1)
assert.ok([56,64].includes(state.usage.jobs))
assert.ok(state.usage.ticks>0)
assert.deepEqual(written['runs/s7/harbor-check.json'].usage,state.usage)
assert.deepEqual(written['runs/s7/harbor-check-best.json'],state.best)
assert.equal(written['runs/s7/harbor-check.json'].stage,'finished')
const stopped=await cloud(args,checkpoint,5)
assert.equal(stopped.usage.jobs,0)
assert.equal(stopped.cutoff,true)
assert.equal(stopped.completed,0)
assert.equal(written['runs/s7/harbor-check.json'].stage,'cutoff')
