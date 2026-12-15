import assert from 'node:assert/strict'
import test from 'node:test'
import {read} from '../season6/common.js'
import {createAgent} from '../season4/agents.js'
import {plan,match,check} from '../season7/polar/bench.js'
import {panels} from '../season7/azimuth/recipe.js'
import {load} from '../season7/meridian/azimuth/bench.js'

test('Speed-seven league and direct panels use fresh layouts for both seats',()=>{
  const used=new Set()
  for(const spec of Object.values(panels)){
    const tasks=plan(spec)
    for(let i=0;i<tasks.length;i+=2){
      const q=tasks[i]
      assert.ok(!used.has(q.seed)&&q.seed>=2007200000&&q.seed<2007280000)
      assert.equal(q.seat,0)
      assert.deepEqual(tasks[i+1],{...q,seat:1})
      used.add(q.seed)
    }
  }
  for(const id of ['Azimuth','Linear']){
    const w=panels.first.players[id]
    assert.equal(w.build.stats[4],7)
    assert.throws(()=>createAgent({...w,azimuth:'Unregistered'},3000))
    assert.throws(()=>createAgent({...w,build:panels.first.players.HeliosPress.build},3000))
  }
})

test('The normal duel dispatcher reproduces the independently wrapped movement policy',()=>{
  const {players,bench}=panels.first
  for(const [t,g] of load('repeat').slice(0,2)){
    const task={...t,condition:t.mode}
    for(const id of ['Linear','Azimuth']){
      const [result,ticks]=match({players,bench,limit:1500},task,id)
      assert.deepEqual([result,ticks],g[id].slice(0,2))
    }
  }
})

test('Both head-to-head orientations exclude self-play and replay from fresh agents',()=>{
  const spec=panels.direct,q=read('season7/azimuth/direct.json'),g=check(spec,q)
  const wdl=rows=>[1,0,-1].map(r=>rows.filter(x=>x.result===r).length)
  const direct=g.Linear.filter(x=>x.enemy==='HeliosPress')
  const reverse=g.HeliosPress.filter(x=>x.enemy==='Linear')
  assert.deepEqual(wdl(direct),[46,1,1])
  assert.deepEqual(wdl(reverse),[3,5,40])
  assert.equal(new Set([...direct,...reverse].map(x=>x.seed)).size,48)
  for(const id of ['Linear','HeliosPress']){
    const i=g[id].findIndex(t=>t.enemy!==id)
    assert.ok(i>=0)
    for(const k of [i,i+1])assert.deepEqual(match(spec,g[id][k],id),q.records[id][k])
  }
  const e=panels.evolved,rows=check(e,read('season7/azimuth/evolved.json'))
  assert.deepEqual(wdl(rows.Linear),[97,8,7])
  assert.deepEqual(wdl(rows.HeliosPress),[96,16,0])
})
