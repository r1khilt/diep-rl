import {test} from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {hash} from '../season7/population/population.js'
import {createAgent} from '../season4/agents.js'
import {stress} from '../season7/transfer/stress.js'
import {registration,plan} from '../season7/jetty/evaluate.js'
import {path,verifySearch,report,unpack} from '../season7/jetty/report.js'
import {candidate} from '../season7/jetty/freeze.js'
import {Squall} from '../season7/jetty/search.js'
import {mirror} from '../season7/jetty/mirror.js'
import '../season7/jetty/factory/gate.test.js'

const actor=read('models/jetty.json'),selection=read(path+'selection.json')
test('Jetty uses the selected rule without inference weights or failed experimental responses',()=>{
  const {initial,final}=verifySearch(selection)
  assert.equal(initial.length,10)
  assert.equal(final[0].name,'Shield')
  assert.deepEqual(actor,candidate(selection))
  assert.deepEqual(actor,{...Squall,jetty:{mirror:selection.mirror}})
  assert.deepEqual(Object.keys(actor.vtrace).sort(),['constant','core','stride'])
  assert.equal(actor.vtrace.constant,21)
  assert.throws(()=>candidate({...selection,chosen:'Rush'}))
  assert.throws(()=>createAgent({...actor,build:{tank:14,stats:actor.build.stats}},3000))
})
test('Jetty opens space under pressure, holds after damage and recovers on clear frames',()=>{
  const choose=mirror(actor.jetty.mirror)
  const plan=(t,hp=1,pressure=0)=>choose({healthFraction:hp},
    {t,nx:1,ny:0,vx:0,vy:0,ux:0,uy:0},
    {scores:new Float64Array(9),pressure},{pressure:0},{})
  const normal=plan(50),crowded=plan(51,1,2)
  assert.ok(crowded.gap>normal.gap&&crowded.protect>normal.protect)
  assert.ok(plan(60,.75).gap>normal.gap)
  assert.ok(plan(89,.75).gap>normal.gap)
  assert.equal(plan(90,.75).gap,normal.gap)
})
test('The locked schedule has identical paired panels, separate head-to-head games and no development starts',()=>{
  assert.deepEqual({...registration('Jetty',actor),search:hash(selection)},read(path+'lock.json'))
  const {gauntlet,extra,direct}=plan('Jetty')
  assert.deepEqual([gauntlet.length,extra.length,direct.length],[768,192,384])
  for(const name of ['Squall','Beacon']){
    const other=plan(name)
    const keys=games=>games.map(({rival,...game})=>game)
    assert.deepEqual(keys(gauntlet),keys(other.gauntlet))
    assert.deepEqual(keys(extra),keys(other.extra))
    assert.equal(direct.filter(job=>job.enemy===name).length,192)
  }
  const seeds=new Set()
  for(const block of [gauntlet,extra,direct]){
    for(let i=0;i<block.length;i+=2){
      const job=block[i]
      assert.equal(job.seat,0)
      assert.deepEqual({...job,seat:1},block[i+1])
      assert.ok(job.seed>=1902500000&&job.seed<1904010000)
      seeds.add(job.seed)
    }
  }
  assert.equal(seeds.size,192+96+192)
})
test('A non-mirror keeps the base behavior in a full simulation',()=>{
  const rival=read('season7/gauntlet/counters/veer.json')
  const run=p=>stress({seed:1902700001,policies:[p,rival],condition:'open',seat:0})
  assert.deepEqual(run(actor),run(Squall))
})

test('Each comparison rebuilds from the registered games and catches tampered results',()=>{
  const results=read(path+'outcomes.json')
  const output=report(results)
  assert.deepEqual(output,read('dashboard/jetty.json'))
  assert.equal(output.games,3264)
  for(const key of ['Squall','Beacon']){
    const d=output.direct[key]
    assert.equal(d.w+d.l+d.d,192)
    assert.equal(d.interval.starts,96)
    assert.equal(d.interval.mean,d.score)
    for(const [field,{scores,delta}] of Object.entries(output.boards)){
      assert.equal(delta[key].starts,['normal','pressure','extra'].includes(field)?96:192)
      assert.ok(Math.abs(scores.Jetty.score-scores[key].score-delta[key].mean)<1e-12)
    }
  }
  const rows=unpack('Jetty',actor,results.Jetty)
  assert.equal(rows.direct.length,384)
  results.Jetty.results.gauntlet[0][1]++
  assert.throws(()=>report(results),/Changed Jetty outcomes/)
})
test('Direct matchup results reproduce from both physical seats and both reference policies',()=>{
  const {direct}=plan('Jetty')
  const recorded=read(path+'outcomes.json').Jetty.results.direct
  for(const i of [0,1,382,383]){
    const {seed,seat,rival,map,limit}=direct[i]
    const {result,ticks}=stress({seed,seat,policies:[actor,rival],condition:map,limit})
    assert.deepEqual([result,ticks],recorded[i])
  }
})
