import assert from 'node:assert/strict'
import test from 'node:test'
import {createAgent} from '../season4/agents.js'
import {read} from '../season6/common.js'
import {comparison,ledger} from '../season7/ternion/comparison.js'
import {Ternion,panels as large} from '../season7/ternion/scale.js'
import {panels,Bearing,Learned} from '../season7/ternion/repeat.js'
import {playable} from '../season7/ternion/playable.js'
import {plan,match} from '../season7/polar/bench.js'

test('Ternion verification keeps seat pairs and distinct training, transfer and timing conditions',()=>{
  assert.deepEqual(ledger(),{games:3393,ticks:4341528})
  const seen=new Set()
  for(const name of ['counter','transfer','timing']){
    const {games,step}=comparison(name)
    for(const r of games.Lumen)if(!r.seat){
      assert.ok(!seen.has(r.seed))
      seen.add(r.seed)
    }
    assert.equal(games.Bearing[2].seed-games.Bearing[0].seed,step)
  }
  assert.equal(seen.size,240)
  for(const p of [...Object.values(large),...Object.values(panels)])for(const q of plan(p))if(!q.seat){
    assert.ok(!seen.has(q.seed))
    seen.add(q.seed)
  }
})
test('Both camera-only runtime policies replay recorded decisions in either seat',()=>{
  assert.deepEqual(Ternion,Bearing)
  assert.throws(()=>playable('Other',read))
  assert.throws(()=>createAgent({...Learned,ternion:{model:{...Learned.ternion.model,trees:[]}}},3000))
  const {games,spec}=comparison('transfer')
  for(const [id,player] of Object.entries({Bearing,Learned})){
    for(const r of games[id].slice(0,2)){
      const out=match({...spec,limit:1500,players:{[id]:player}},r,id)
      assert.deepEqual(out.slice(0,2),[r.result,r.ticks])
    }
  }
})
