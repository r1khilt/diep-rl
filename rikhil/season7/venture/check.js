// Verify that a JSON checkpoint survives interruption on an update boundary.
import assert from 'node:assert/strict'
import {gzipSync} from 'node:zlib'
import {recipe} from './config.js'
import {train} from './train.js'
import {replay} from './learn.js'
import {bundle} from './resume.js'
const roundtrip=x=>JSON.parse(JSON.stringify(x))
export async function check(){
  const config={...recipe('smoke'),seed:1320200000,noise:1323200000,limit:1050}
  const uninterrupted=await train(config,null,null,{seconds:0,steps:0})
  const partial=await train(config,null,null,{seconds:0,steps:1})
  assert.equal(partial.done,false)
  assert.ok(partial.history[0].metrics.informed>0)
  assert.throws(()=>replay(config,partial))
  const packet=roundtrip(bundle(config,partial))
  const continued=await train(packet.config,null,packet.previous,{seconds:0,steps:0})
  assert.ok(continued.done)
  assert.deepEqual(continued.history,uninterrupted.history)
  assert.deepEqual(continued.state,uninterrupted.state)
  assert.equal(continued.usage.jobs,uninterrupted.usage.jobs)
  assert.equal(continued.usage.ticks,uninterrupted.usage.ticks)
  assert.deepEqual(await train(config,null,roundtrip(continued)),continued)
  const corrupt=roundtrip(partial)
  corrupt.history[0].records[1].g[0]+=1
  // Even a zero advantage can mask a gradient change. Perturb a Fisher term too.
  corrupt.history[0].records[1].f[0]+=1
  assert.throws(()=>bundle(config,corrupt))
  assert.throws(()=>bundle({...config,limit:config.limit+1},partial))
  console.log('Resume matches uninterrupted',continued.usage.jobs,continued.usage.ticks,
    gzipSync(JSON.stringify(continued)).toString('base64').length)
}
if(import.meta.main)await check()
