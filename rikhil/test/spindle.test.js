import assert from 'node:assert/strict'
import test from 'node:test'
import {summary} from '../season7/spindle/report.js'
import {load,model,design,Auto} from '../season7/spindle/run.js'
import {createSpindle} from '../season7/spindle/index.js'
import {game} from '../season7/spindle/game.js'
import {digest} from '../season7/matched.js'

test('Spindle matches the pilot before evidence and preserves aim',()=>{
  const raw={dx:-1,dy:0,fire:true,aimX:.45,aimY:-.13}
  const actor=createSpindle(load('local'),3000,()=>raw)
  const f={tick:0,alive:true,gridX:0,gridY:0,entities:[]}
  assert.equal(actor(f),raw)
  const entities=[34,9,10].map((radius,i)=>({radius,sides:1,color:15,x:[400,345,360][i],y:0}))
  const a=actor({...f,tick:1,entities})
  assert.equal(a,actor({...f,tick:1,entities}))
  assert.equal(a.dx,1)
  assert.equal(a.aimX,raw.aimX)
  assert.equal(a.aimY,raw.aimY)
})
test('Spindle counts, outcomes and intervals reconstruct on distinct seeds',()=>{
  assert.deepEqual(summary(),load('report'))
  const seen=new Set()
  for(const stage of ['screen','repeat','novel','opening','control']){
    const {tasks,bench}=design(stage)
    for(const {seed,seat} of tasks)if(!seat){
      assert.ok(seed>=2100000000&&seed<2110000000&&!seen.has(seed))
      seen.add(seed)
    }
    if(stage==='novel')assert.equal(new Set([Auto,...Object.values(bench)].map(digest)).size,6)
  }
})
test('Spindle replays both seats on a changed independent layout',()=>{
  const {arms,rows}=load('repeat')
  const i=rows.findIndex(([,g])=>g[0][1]!==g[1][1])
  assert.ok(i>=0)
  for(const [task,g] of rows.slice(i-i%2,i-i%2+2)){
    assert.deepEqual(arms.map(p=>game(model(p),Auto,task)),g)
  }
})
test('The independent first-wave probe reconstructs the separate ledger',async()=>{
  const {tasks}=await import('../season7/spindle/probe.js')
  const {rows}=load('probe')
  assert.deepEqual(rows.map(q=>q[0]),tasks())
  assert.equal(rows.length,688)
  assert.equal(rows.reduce((s,r)=>s+r[1][1],0),235806)
})
