import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {recipe} from '../season7/oracle/league.js'
import {interval} from '../season7/stats.js'
import {replay} from '../season7/matched.js'
import {players,dev,Summit} from '../season7/summit/recipe.js'
import {players as hard,bench} from '../season7/summit/hard.js'
import {arms,seed,n,modes,seen,held} from '../season7/pulse/arena.js'

test('Oracle league includes all six pilots and counts the interrupted run only once',()=>{
  const {modes,rivals,repeat,reports}=read('season7/oracle/league.json')
  let train=0,test=0
  assert.deepEqual(Object.keys(reports),['a','b','c','q','qt','qc'])
  for(const [id,r] of Object.entries(reports)){
    const input=recipe(id)
    assert.equal(r.seed,input.seed)
    assert.deepEqual(Object.keys(input.actors),rivals)
    assert.equal(r.interrupted,id==='b')
    assert.equal(r.rounds,id==='b'?2:input.rounds)
    const g=Object.fromEntries(Object.entries(r.methods).map(([method,s])=>{
      const rows=[]
      for(let j=0;j<repeat;j++)for(const condition of modes)for(const enemy of rivals)for(const seat of [0,1]){
        const i=rows.length
        rows.push({enemy,condition,seat,seed:r.evalSeed+(i>>1),result:s.records[i]})
      }
      assert.equal(rows.length,s.records.length)
      assert.equal(s.points,rows.reduce((sum,g)=>sum+(g.result+1)/2,0)/rows.length)
      test+=rows.length
      return [method,rows]
    }))
    assert.ok(g[r.selected])
    assert.equal(r.test.jobs,Object.keys(g).length*2080)
    for(const [method,rows] of Object.entries(g)){
      const s=r.methods[method]
      assert.deepEqual(interval(rows,g.base,4000,r.evalSeed),s.delta)
      if(method==='td')assert.deepEqual(interval(rows,g.paired,4000,r.evalSeed),s.vsPaired)
    }
    train+=r.usage.jobs
  }
  assert.deepEqual([train,test],[1484182,43680])
})

test('Summit and Ridge gains and losses reproduce from complete paired records',()=>{
  const {score,stress}=read('season7/summit/summary.json')
  assert.deepEqual(read('models/summit.json'),Summit)
  assert.deepEqual(Object.keys(score.summary),Object.keys(players))
  const second=read('season7/summit/hard.json')
  assert.deepEqual(Object.keys(second.summary),Object.keys(hard))
  for(const [data,roster] of [[score,dev.bench],[second,bench]]){
    const {rivals,summary,usage}=data
    assert.deepEqual(rivals,Object.keys(roster))
    const rows=id=>replay({...data,enemies:rivals},summary[id].outcomes)
    const base=rows('Kestrel')
    assert.equal(usage.jobs,base.length*Object.keys(summary).length)
    for(const [id,s] of Object.entries(summary)){
      const g=rows(id)
      const item=s.details?.all??s.stats.whole
      const delta=s.details?.all.diffs.Kestrel??s.stats?.whole.delta
      if(delta)assert.deepEqual(interval(g,base),delta)
      for(const [i,key] of ['l','d','w'].entries())assert.equal(g.filter(r=>r.result===i-1).length,item[key])
    }
  }
  assert.equal(stress.games,18432)
  assert.equal(stress.stats.view.panels.all.at(-1).w,592)
  assert.equal(stress.stats.fixed.panels.all.at(-1).w,342)
})

test('Pulse action options use a distinct common pilot and all 19,200 outcomes re-pair',()=>{
  const q=read('dashboard/s7-pulse.json')
  assert.deepEqual([q.seed,q.n,q.modes,q.seen,q.held],[seed,n,modes,Object.keys(seen),Object.keys(held)])
  assert.deepEqual(Object.keys(q.summary),arms)
  const rows={}
  for(const id of arms){
    const s=q.summary[id]
    assert.equal(s.outcomes.length,12)
    rows[id]=s.outcomes.flatMap((results,i)=>replay({seed,n,modes,enemies:[[...q.seen,...q.held][i]]},results))
    assert.equal(rows[id].length,3840)
    assert.deepEqual(interval(rows[id],rows.pilot),s.stats.overall.vsPilot)
    if(id==='pilot')continue
    assert.equal(s.usage.jobs,16384)
    assert.equal(s.histogram.reduce((a,b)=>a+b),384)
    if(id!=='control')assert.ok(s.maxError<.001)
    if(['mlp','gru'].includes(id))assert.deepEqual(rows[id],rows.pilot)
  }
  assert.deepEqual(interval(rows.both,rows.control),q.summary.both.stats.overall.vsControl)
})
