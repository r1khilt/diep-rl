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

test('Fifty rivals compare the identical Vortex against the two earlier exports',()=>{
  const {spec,games}=away('expanded','native',['Rapid5','Haven2','Vortex'])
  assert.equal(Object.keys(spec.bench).length,50)
  assert.equal(new Set(games.Vortex.map(r=>r.tank)).size,18)
  for(const [name,model] of [['Rapid5','rapid5'],['Haven2','haven2'],['Vortex','vortex']])
    assert.deepEqual(spec.players[name],read('models/'+model+'.json'))
  const r=table(games.Vortex,games.Rapid5,spec.seed,false)
  const h=table(games.Vortex,games.Haven2,spec.seed,false)
  assert.equal(r.starts,600)
  assert.deepEqual(tally(r.after),[1089,103,8])
  assert.deepEqual(tally(r.base),[1068,115,17])
  assert.deepEqual(tally(h.base),[1057,142,1])
  assert.ok(r.delta.lo>.004&&h.delta.lo>.011)
  assert.deepEqual(r.grid,[[94,1,20],[0,7,10],[9,0,1059]])
  const settled=away('expanded','settled',['Rapid5','Haven2','Vortex'])
  assert.deepEqual(games.Vortex.map(q=>q.seed),settled.games.Vortex.map(q=>q.seed))
  assert.ok(settled.games.Vortex.some((g,i)=>g.result!==games.Vortex[i].result))
})

test('The two-tick mirror gain repeats on both builds with twenty fresh starts per rival',()=>{
  const {spec,games:g}=away('mirrors','native',['Rapid5','Dual5','Rapid7','Dual7'])
  const a=table(g.Dual5,g.Rapid5,spec.seed,false)
  const b=table(g.Dual7,g.Rapid7,spec.seed,false)
  assert.equal(a.starts,160)
  assert.deepEqual(tally(a.after),[173,64,83])
  assert.deepEqual(tally(a.base),[75,80,165])
  assert.deepEqual(tally(b.after),[151,106,63])
  assert.deepEqual(tally(b.base),[124,137,59])
  assert.ok(a.delta.lo>.12&&b.delta.lo>.03)
})

test('Vortex isolates the two-tick gain against four strong pilots in the primary simulator',()=>{
  const c=panels.direct
  const g=check(c,read('season7/gannet/direct.json'))
  const r=table(g.Vortex,g.Rapid5,c.seed,false)
  assert.deepEqual(tally(r.after),[231,166,275])
  assert.deepEqual(tally(r.base),[184,177,311])
  const half=g=>['half','sampled','near','far'].includes(g.condition)
  const score=f=>table(g.Vortex.filter(f),g.Rapid5.filter(f),c.seed,false)
  assert.ok(score(half).delta.lo>.1)
  assert.ok(score(q=>!half(q)).delta.mean<0)
  assert.ok(score(q=>q.enemy==='Rapid5').after.mean>.58)
  assert.equal(score(q=>q.enemy==='School').delta.mean,0)
})
