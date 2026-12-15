import assert from 'node:assert/strict'
import test from 'node:test'
import {read} from '../season6/common.js'
import {plan,check,match} from '../season7/polar/bench.js'
import {soloFeeds} from '../season7/orion/feeds.js'
import {panels} from '../season7/orion/recipe.js'

test('All handicap schedules keep their own starts and a full-speed rival',()=>{
  const used=new Set()
  for(const c of Object.values(panels)){
    for(const mode of c.conditions)assert.deepEqual(soloFeeds[mode].rivalTransport,{})
    for(const task of plan(c))if(!task.seat){
      assert.ok(task.seed>=1792600000&&task.seed<1792690000&&!used.has(task.seed))
      used.add(task.seed)
    }
  }
})

test('The room comparison reproduces both seats for every handicap',()=>{
  const c=panels.first,q=read('season7/orion/first.json')
  const g=check(c,q)
  for(const condition of c.conditions){
    const i=g.Vega.findIndex(r=>r.condition===condition)
    assert.ok(i>=0)
    for(const j of [i,i+1])assert.deepEqual(match(c,g.Vega[j],'Vega'),q.records.Vega[j])
  }
})
