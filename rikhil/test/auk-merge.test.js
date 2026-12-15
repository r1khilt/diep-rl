import test from 'node:test'
import assert from 'node:assert/strict'
import {game,baseline} from '../season7/auk/games.js'
import {inspect,packets} from '../season7/auk/merge.js'

const data=packets()
const {panels,usage,winner}=inspect(data)
test('Auk reranks 15 searches and charges only six new rounds of games',()=>{
  assert.equal(winner,'S10G5A5')
  assert.deepEqual(usage,{jobs:10704,ticks:4179613,starts:1608})
  assert.deepEqual(Object.keys(panels),['short','qualify','screen','fixed','hard','other'])
  assert.equal(Object.keys(data.short.players).length,19)
  assert.equal(data.qualify.players.Haven2,null)
  assert.equal(data.cost.frames,10914)
  assert.ok(data.hard.report.all.diff.lo>.03)
  assert.ok(data.fixed.report.all.diff.mean<0)
  assert.equal(data.other.config.n,1)
  assert.equal(data.other.report.all.changed,19)
})
test('Regenerate both seats of a held adversary and two unexpected interventions',()=>{
  const actor={...baseline,auk:data.local}
  for(const k of ['hard','other']){
    const {slots,opponents}=panels[k]
    for(const seat of [0,1]){
      const i=data[k].rows.Auk.findIndex((r,j)=>slots[j].seat===seat&&r[4]>0&&r[0]!==data[k].rows.Haven2[j][0])
      assert.ok(i>=0)
      const q=slots[i]
      assert.deepEqual(game(q,actor,opponents[q.enemy],data[k].config.limit),data[k].rows.Auk[i])
    }
  }
})
test('A changed ranking, a missing seat and inconsistent time measurements each fail verification',()=>{
  for(const edit of [
    p=>p.qualify.players[winner].drive=999,
    p=>p.screen.rows.Haven2.pop(),
    p=>p.cost.groups.all.median.Auk=0
  ]){
    const q=structuredClone(data)
    edit(q)
    assert.throws(()=>inspect(q))
  }
})
