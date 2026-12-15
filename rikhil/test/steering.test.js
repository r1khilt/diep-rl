import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {panels as fan} from '../season7/sundial/fan.js'
import {panels as luff} from '../season7/luff/filter.js'
import {plan,match,check} from '../season7/polar/bench.js'
import {table} from '../season7/polar/paired.js'

test('Opponent builds and controls can be varied independently in the Penta Shot study',()=>{
  const c=fan.exchange,{bench,players}=c
  for(const i of [0,1]){
    assert.deepEqual(bench['Pilot'+i+'Build0'].wild,bench['Pilot'+i+'Build1'].wild)
    assert.deepEqual(bench['Pilot0Build'+i].build,bench['Pilot1Build'+i].build)
  }
  assert.deepEqual(players.Five.build,players.Rapid5.build)
  assert.deepEqual(players.Variable.build,players.Rapid7.build)
  const q=read('season7/sundial/exchange.json'),g=check(c,q)
  assert.deepEqual(q.records.Haven2,q.records.Variable)
  const contrast=table(g.Rapid7,g.Variable,c.seed)
  assert.deepEqual(contrast.grid,[[4,0,3],[16,0,16],[26,0,255]])
  assert.ok(contrast.delta.hi<0)
  assert.equal(plan(fan.fans).length,1536)
  for(const seat of [0,1]){
    const index=g.Rapid7.findIndex((r,i)=>r.seat===seat&&r.result<g.Variable[i].result)
    assert.ok(index>=0)
    assert.deepEqual(match(c,g.Rapid7[index],'Rapid7'),q.records.Rapid7[index])
  }
})
test('The Luff guard rejects a recognized mirror and permits real changes elsewhere',()=>{
  const c=luff.shield,q=read('season7/luff/shield.json')
  const g=check(c,q)
  assert.equal(g.Variable.length,288)
  for(const k of ['Gated','Guarded','Inside']){
    assert.equal(c.players[k].luff.guard,'rapid')
    const i=g[k].findIndex((e,i)=>e.result!==g.Variable[i].result)
    assert.ok(i>=0)
    assert.deepEqual(match(c,g[k][i],k),q.records[k][i])
    for(const [j,game] of g[k].entries())if(game.enemy==='Haven2')assert.deepEqual(q.records[k][j],q.records.Variable[j])
  }
})
