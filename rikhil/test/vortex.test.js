import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {read} from '../season6/common.js'
import {digest} from '../season7/matched.js'
import {check,match} from '../season7/polar/bench.js'
import {table} from '../season7/polar/paired.js'
import {audit} from '../season7/gannet/release.js'
import {combine as away} from '../season7/gannet/away.js'
import {panels} from '../season7/gannet/fusion.js'

const tally=x=>[x.w,x.l,x.d]
test('Vortex is the evaluated model and its comparisons distinguish opponent and class weighting',()=>{
  const {hash,primary,native,byClass}=audit()
  assert.equal(hash,'0d8e4f28ba2a0f1d6b60f63cf6f8880158d47956d53c3c5ed9cca721268839f2')
  assert.equal(hash,digest(read('models/vortex.json')))
  assert.deepEqual(tally(primary.after),[136,11,13])
  assert.deepEqual(tally(primary.base),[123,18,19])
  assert.deepEqual(tally(native.after),[1136,110,2])
  assert.deepEqual(tally(native.base),[1090,143,15])
  assert.deepEqual(native.grid,byClass.grid)
  assert.equal(native.starts,624)
  assert.ok(primary.delta.lo>.03&&native.delta.lo>.018&&byClass.delta.lo>.018)
  assert.ok(byClass.after.mean<native.after.mean)
})

test('Both seats of a changed near-camera layout replay from the exported Vortex',()=>{
  const q=read('season7/gannet/combined.json')
  const spec=structuredClone(panels.combined)
  spec.players.Vortex=read('models/vortex.json')
  const g=check(spec,q)
  assert.deepEqual([q.usage.jobs,q.usage.ticks],[800,459170])
  for(const seat of [0,1]){
    const i=g.Vortex.findIndex(row=>row.seed===2140500057&&row.seat===seat)
    assert.equal(g.Vortex[i].enemy,'Haven2')
    assert.ok(g.Vortex[i].result>g.Rapid5[i].result)
    for(const id of ['Rapid5','Vortex'])
      assert.deepEqual(match(spec,g[id][i],id),q.records[id][i])
  }
})

test('The evolved mirror draw is retained alongside the faster-build pilot',()=>{
  const {spec,games:g}=away('evolved','native',['Rapid5','Dual5'])
  const r=table(g.Dual5,g.Rapid5,spec.seed,false)
  assert.deepEqual(tally(r.after),[390,49,9])
  assert.deepEqual(tally(r.base),[384,43,21])
  assert.ok(Math.abs(r.delta.mean)<1e-12)
  const q=away('scout','native',['Rapid5','Dual5','Rapid7','Dual7'])
  const fast=table(q.games.Dual7,q.games.Rapid7,q.spec.seed,false)
  assert.deepEqual(tally(fast.after),[20,19,9])
  assert.deepEqual(tally(fast.base),[17,15,16])
})

test('The published CLI example reproduces both finishes',()=>{
  for(const [id,seconds,result] of [['Vortex',36.2,'First'],['Rapid5',55.04,'Second']]){
    const s=execFileSync(process.execPath,['season6/play.js','2140500036','Haven2','sampled','0','60',id],{encoding:'utf8'})
    assert.ok(s.includes(id+' in seat 1 · '+seconds+' s'))
    assert.ok(s.includes(result+' player won'))
  }
})
