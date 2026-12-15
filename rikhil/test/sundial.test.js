import assert from 'node:assert/strict'
import test from 'node:test'
import {read} from '../season6/common.js'
import {digest} from '../season7/matched.js'
import {plan,check,match} from '../season7/polar/bench.js'
import {panels as tactics,Sundial} from '../season7/sundial/recipe.js'
import {panels as builds,Rapid5,Rapid7,Stout,Swift,Six} from '../season7/sundial/speed.js'
import {panels as league,trainingLines} from '../season7/sundial/pressure.js'
import {Haven2} from '../season7/sirocco/recipe.js'
import {Variable} from '../season7/sirocco/extension.js'

test('Sundial holds the equipped build and compares one camera response at a time',()=>{
  const {players}=tactics.short
  for(const w of Object.values(players))assert.deepEqual(w.build,Haven2.build)
  assert.deepEqual({...players.Variable,auk:players.Volley.auk},players.Volley)
  assert.ok(Sundial.auk.volley)
  assert.deepEqual({...players.Gyre,auk:players.Volley.auk},Sundial)
  assert.equal(Sundial.prismarc.rules.regular,'Gyreregular')
  for(const [w,s,p] of [[Stout,5,Sundial],[Six,6,Sundial],[Swift,7,Sundial],[Rapid5,5,Variable],[Rapid7,7,Variable]]){
    assert.equal(w.build.stats[4],s)
    assert.equal(w.build.stats.reduce((a,b)=>a+b),33)
    const {trim,...base}=w
    assert.deepEqual(s===7?base:w.ballast.pilot,p)
    assert.equal(w.trim.gate,'rapid')
  }
})
test('All experiments reserve distinct layout seeds and keep both starting seats',()=>{
  const used=new Set()
  for(const spec of Object.values({...tactics,...builds,...league})){
    const tasks=plan(spec)
    for(let i=0;i<tasks.length;i+=2){
      const q=tasks[i]
      assert.equal(q.seat,0)
      assert.deepEqual({...q,seat:1},tasks[i+1])
      assert.ok(q.seed>=2001000000&&q.seed<2010000000&&!used.has(q.seed))
      used.add(q.seed)
    }
  }
  const lines=trainingLines()
  assert.deepEqual(Object.keys(lines),Object.keys(league.raiders.bench))
  const rivals={...league.peers.bench,...league.lines.bench}
  assert.deepEqual(Object.keys(rivals).sort(),Object.keys(lines).sort())
  assert.equal(new Set(Object.values(rivals).map(w=>w.build.tank)).size,9)
  assert.equal(Object.keys(league.peers.bench).length,14)
  assert.equal(league.lines.n,league.peers.n)
  assert.equal(digest(league.lines.players),digest(league.peers.players))
})
test('The six Factory rivals distinguish the new stat allocation from the steering change',()=>{
  const spec=league.factories,q=read('season7/sundial/factories.json')
  const games=check(spec,q)
  assert.equal(q.usage.jobs,13440)
  assert.equal(q.usage.ticks,3236193)
  assert.deepEqual(q.records.Rapid7,q.records.Haven2)
  assert.deepEqual(q.records.Stout,q.records.Five)
  assert.deepEqual(q.records.Rapid5,q.records.Five)
  const score=(k,e)=>games[k].filter(g=>!e||e===g.enemy).reduce((a,r)=>a+(1+r.result)/2,0)
  assert.equal(score('Rapid5'),2314.5)
  assert.equal(score('Haven2'),2221.5)
  assert.equal(score('Rapid5','School')-score('Haven2','School'),47)
  for(const e of Object.keys(spec.bench))assert.ok(score('Rapid5',e)>score('Haven2',e))
  for(const seat of [0,1]){
    const i=games.Rapid5.findIndex((g,j)=>g.enemy==='School'&&g.seat===seat&&g.result!==games.Haven2[j].result)
    assert.ok(i>=0)
    assert.deepEqual(match(spec,games.Rapid5[i],'Rapid5'),q.records.Rapid5[i])
  }
})
test('Two-seat registry play agrees with the first mixed arm comparisons',()=>{
  for(const [id,spec,k,enemy,n] of [['short',tactics.short,'Sundial','Hunter',1440],
    ['speed',builds.speed,'Rapid5','TwinV0',2880]]){
    const q=read('season7/sundial/'+id+'.json')
    const games=check(spec,q),tasks=plan(spec)
    assert.equal(q.usage.jobs,n)
    for(const seat of [0,1]){
      const i=games[k].findIndex((r,j)=>r.enemy===enemy&&r.seat===seat&&r.ticks!==games.Haven2[j].ticks)
      assert.ok(i>=0)
      assert.deepEqual(match(spec,tasks[i],k),q.records[k][i])
    }
  }
})
