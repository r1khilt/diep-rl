import assert from 'node:assert/strict'
import test from 'node:test'
import {groups,summary} from '../season7/spindle/rock/report.js'
import {load,model,design} from '../season7/spindle/rock/run.js'
import {createArc} from '../season7/spindle/rock/index.js'
import {game} from '../season7/spindle/rock/game.js'
import {digest} from '../season7/matched.js'

test('Rock pursuit can act before body visibility and preserves the original aim',()=>{
  const base={dx:-1,dy:0,aimX:.2,aimY:-.1,fire:true}
  const actor=createArc(load('local'),3000,()=>base)
  const frame=(tick,exhaust)=>({alive:true,tick,gridX:0,gridY:0,entities:[
    {x:490-20*tick,y:0,radius:18,color:15,sides:1},
    ...(exhaust?[{x:510,y:4,radius:8,color:15,sides:1}]:[])
  ]})
  assert.equal(actor(frame(0)),base)
  assert.equal(actor(frame(1)),base)
  const f=frame(2,true),a=actor(f)
  assert.notEqual(a,base)
  assert.equal(a,actor(f))
  assert.equal(a.aimX,base.aimX)
  assert.equal(a.aimY,base.aimY)
  assert.equal(actor.usage(),1)
  const seen=frame(3,true)
  seen.entities.push({x:670,y:0,radius:34,color:15,sides:1})
  assert.equal(actor(seen),base)
})
test('Arc evidence reproduces on disjoint starts, mutations and controls',()=>{
  assert.deepEqual(summary(),load('report'))
  const seen=new Set()
  for(const stage of groups){
    const {tasks,bench}=design(stage)
    for(const {seed,seat} of tasks)if(!seat){
      assert.ok(seed>=2130000000&&seed<2135000000&&!seen.has(seed))
      seen.add(seed)
    }
    if(stage==='novel')assert.equal(new Set([design('repeat').bench.Rock,...Object.values(bench)].map(digest)).size,6)
    if(stage==='control')for(const rival of Object.values(bench))assert.notEqual(rival.build.tank,55)
  }
})
test('Arc replays both seats of a changed independent start',()=>{
  const {players,rows}=load('repeat')
  const i=rows.findIndex(([,g])=>g[0][0]!==g[1][0])
  assert.ok(i>=0)
  for(const [task,g] of rows.slice(i-i%2,i-i%2+2)){
    assert.deepEqual(players.map(p=>game(model(p),design('repeat').bench.Rock,task)),g)
  }
})
