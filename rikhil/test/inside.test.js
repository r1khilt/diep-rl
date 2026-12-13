import {test} from 'node:test'
import assert from 'node:assert/strict'
import {read,count} from '../season6/common.js'
import {duel} from '../season6/duel.js'
import {setTimeout as sleep} from 'node:timers/promises'
const data=read('dashboard/s6-pin.json')
const inside=read('models/inside.json'),tempo=read('models/tempo.json')
test('Inside stays frozen for independent seat pairs and one match per mirror',()=>{
 assert.equal(data.stage,'Complete')
 assert.deepEqual(data.history.find(r=>r.name===data.winner).p,inside)
 assert.equal(Object.keys(data.panels).length,7)
 for(const [label,{rows,...r}] of Object.entries(data.panels)){
  const mirror=label.endsWith('mirror')
  assert.equal(rows.length,label==='Inside vs Tempo'?64:32)
  for(const [k,v] of Object.entries(count(rows)))assert.equal(r[k],v)
  for(const [i,g] of rows.entries()){
   assert.equal(g.seed,15200000+(mirror?i:i>>1))
   assert.equal(g.seat,mirror?0:i%2)
   assert.equal(g.limit,1500)
  }
 }
})
test('Published Inside clips replay from the two checkpoints',async()=>{
 const clips=read('dashboard/s6-inside-clips.json')
 assert.deepEqual(clips.map(r=>r.result),[1,-1])
 for(const {label,player,opponent,...sample} of clips){
  // Match the serialized trace, including JSON normalization of negative zero.
  const replay=duel({...sample,policies:[inside,tempo],stride:2})
  assert.deepEqual(JSON.parse(JSON.stringify(replay)),sample)
  await sleep(400)
 }
})

test('Corner uses fresh starts in both seats and reproduces its saved decision windows',async()=>{
 const {panels,stage}=read('dashboard/s6-corner.json')
 const corner=read('models/corner.json')
 assert.equal(stage,'Complete')
 for(const [key,r] of Object.entries(panels)){
  const mirror=key.endsWith('mirror')
  assert.equal(r.games,mirror?32:64)
  for(const [i,g] of r.rows.entries()){
   assert.equal(g.seed,15300000+(mirror?i:i>>1))
   assert.equal(g.seat,mirror?0:i%2)
  }
 }
 const sample=panels['Corner vs Tempo'].rows.find(g=>g.intervals.length)
 assert.ok(sample)
 assert.deepEqual(duel({...sample,policies:[corner,tempo]}),sample)
 await sleep(450)
})
