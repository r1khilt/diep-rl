import assert from 'node:assert/strict'
import {cloud} from './cloud.js'
const args=['quay-smoke','925168000','1','6','4','5']
const files={}
const put=(name,value)=>{files[name]=structuredClone(value)}
const result=await cloud(args,put)
assert.equal(result.stage,'finished')
assert.equal(result.completed,1)
assert.ok(result.usage.jobs>=68)
assert.ok(result.usage.ticks>0)
assert.deepEqual(files['runs/s7/quay-smoke.json'],result)
assert.deepEqual(files['runs/s7/quay-smoke-best.json'],result.best)
const stopped=await cloud(args,put,5)
assert.ok(stopped.cutoff)
assert.equal(stopped.completed,0)
assert.equal(stopped.usage.jobs,0)
const {run}=await import('./balanced.js')
const test=await run(['quay-balanced-smoke','925169000','1','6','4','5'],put)
assert.equal(test.completed,1)
assert.equal(test.scheme,'quay-balanced')
assert.ok(test.history[0].ranks.some(row=>row.harbor>=0))
assert.deepEqual(files['runs/s7/quay-balanced-smoke-best.json'],test.best)
