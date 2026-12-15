import assert from 'node:assert/strict'
import test from 'node:test'
import {read} from '../season6/common.js'
import {panels} from '../season7/gannet/fullrate.js'
import {check,match} from '../season7/polar/bench.js'
import {table} from '../season7/polar/paired.js'
import {choice} from '../season7/gyre/selection.js'
import {comparison} from '../season7/estuary/low/study.js'

test('Full-rate Forest preserves the other branches and replays changed outcomes in both seats',()=>{
  const c=panels.regular,q=read('season7/gannet/regular.json'),g=check(c,q)
  assert.deepEqual(c.players.Vortex,read('models/vortex.json'))
  const r=table(g.Forest,g.Vortex,c.seed,false)
  assert.deepEqual(r.grid,[[17,5,0],[0,76,1],[0,0,21]])
  for(const seat of [0,1]){
    const i=g.Forest.findIndex((p,j)=>p.seat===seat&&p.result!==g.Vortex[j].result)
    assert.ok(i>=0)
    for(const k of ['Vortex','Forest'])assert.deepEqual(match(c,g[k][i],k),q.records[k][i])
  }
  const control=read('season7/gannet/protected.json')
  check(panels.protected,control)
  for(const v of Object.values(control.records))assert.deepEqual(v,control.records.Vortex)
})
test('Irregular Gyre qualification uses only its designated training opponents',()=>{
  const r=choice('train','gaps',read('season7/gyre/traingaps.json'))
  assert.equal(r.id,'Fixed1')
  assert.equal(r.gene.kind,'gaps')
  assert.equal(r.order[0].score,740.5/1200)
})
test('Lower speed scores distinguish three Factory rivals from the whole roster',()=>{
  const {config,games}=comparison('main')
  assert.equal(Object.keys(config.bench).length,36)
  for(const [k,w,total] of [['Dual4',70,743],['Dual5',64,766]]){
    const r=games[k].filter(q=>q.tank===52)
    assert.equal(r.length,72)
    assert.equal(r.filter(q=>q.result===1).length,w)
    assert.equal(games[k].filter(q=>q.result===1).length,total)
  }
  assert.equal(comparison('shift').games.Dual4.length,576)
})
