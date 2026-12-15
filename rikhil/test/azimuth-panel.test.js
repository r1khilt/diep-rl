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
