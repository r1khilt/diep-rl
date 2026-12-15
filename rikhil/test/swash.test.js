import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {match,plan} from '../season7/polar/bench.js'
import {ids,outcomes,scan,unpack,validate} from '../season7/swash/collect.js'
import {inspect} from '../season7/swash/fit.js'
import {combination,panels,models} from '../season7/swash/study.js'
import {install} from '../season7/swash/playable.js'
import {choose,predict} from '../season7/swash/index.js'
import {table} from '../season7/polar/paired.js'
import {panels as old} from '../season7/gyre/paired.js'
import {digest} from '../season7/matched.js'

test('Swash learns only from rivalhalf and trainedhalf with entire opponents in a fold',()=>{
  const {worst,probes,results}=inspect()
  assert.equal(probes,336)
  assert.ok(worst<1e-5)
  assert.deepEqual(results.Swash,{switches:198,changed:101,points:26.5,extraLosses:-48})
  const fit=read('season7/swash/fit.json')
  fit.folds.Dash=4
  assert.throws(()=>inspect(fit))
  const seeds=new Set()
  for(const p of [...ids.map(k=>old[k]),...Object.values(panels)])for(const row of plan(p)){
    if(row.seat)continue
    assert.ok(!seeds.has(row.seed))
    seeds.add(row.seed)
  }
  assert.ok(!Object.values(old.rivalhalf.bench).map(digest).includes(digest(panels.initial.bench.Hard)))
})
test('Both continuations have the same visible history and earlier commands',()=>{
  for(const k of ids){
    const p=old[k],q=validate(k),rows=outcomes(k)
    const tasks=plan(p)
    for(const seat of [0,1]){
      const i=rows.findIndex(r=>r.seat===seat&&r.y!==0)
      const a=scan(p,tasks[i],'Rapid5')
      assert.deepEqual(a,scan(p,tasks[i],'Dual5'))
      assert.deepEqual(a.frame,q.frames[i])
    }
  }
  const q=validate('nexthalf')
  q.frames.find(Boolean)[1]='YWJj'
  assert.throws(()=>validate('nexthalf',q))
})
test('New layouts use the frozen models and reproduce both branches in the real dispatcher',()=>{
  const {spec,games,decisions}=combination('nexthalf')
  const q=read('season7/gyre/nexthalf.json')
  for(const id of Object.keys(models)){
    for(const choice of [0,1])for(const seat of [0,1]){
      const i=games[id].findIndex((r,i)=>decisions[id][i]===choice&&seat===r.seat&&
        games.Rapid5[i].result!==games.Dual5[i].result)
      assert.ok(i>=0)
      assert.deepEqual(match(spec,games[id][i],id),q.records[choice?'Dual5':'Rapid5'][i])
    }
  }
  const {after,base}=table(games.Swash,games.Dual5,spec.seed,false)
  assert.deepEqual([after.w,after.l,after.d],[530,92,530])
  assert.equal(base.l-after.l,20)
})
test('A camera gap or absent mirror cannot trigger a second decision',()=>{
  const p=panels.check,rows=plan(p)
  for(const row of rows.filter(r=>r.seed%11===0)){
    assert.deepEqual(match(p,row,'Vortex'),match(p,row,'Swash'))
  }
  const timing=read('season7/swash/cost.json')
  assert.equal(timing.frames,4800)
  assert.equal(timing.streams.length,16)
  assert.equal(timing.results.Swash.cpu.length,7)
})
test('Swash defaults to Dual on a tie and validates network and build',()=>{
  const p=models.Swash
  assert.equal(choose(p,[0,0]),'Gyrehalf')
  assert.equal(choose(p,[0,.5]),'Keep')
  const x=unpack(validate('nexthalf').frames.find(Boolean))
  assert.throws(()=>predict([],x))
  assert.throws(()=>predict(p.nets,x.slice(1)))
  assert.throws(()=>install(panels.initial.players.Rapid5,p))
  assert.throws(()=>install(panels.initial.players.Swash,p))
})
