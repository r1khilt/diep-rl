import test from 'node:test'
import assert from 'node:assert/strict'
import {createWhorl,crossing} from '../season7/whorl/index.js'
import {design,load,model} from '../season7/whorl/run.js'
import {game} from '../season7/whorl/game.js'
import {paired} from '../season7/whorl/stats.js'

test('Line crossing uses only tracked inbound shots and respects reflection',()=>{
  const q={x:100,y:30,u:-10,v:1,r:14,count:2}
  const frame={x:0,y:0,row:[q,{...q,u:10},{...q,count:1},{...q,r:18}]}
  assert.equal(crossing(frame,1,0),40)
  q.y*=-1;q.v*=-1
  assert.equal(crossing(frame,1,0),-40)
  q.u=0
  assert.equal(crossing(frame,1,0),null)
})

test('Lock requires three spaced pairs and leaves pilot aim intact',()=>{
  const shot=(x,y,radius=14)=>({x,y,radius,sides:1,color:15})
  const f={gridX:0,gridY:0,alive:true,entities:[shot(400,0,34),shot(335,19),shot(335,-19)]}
  const a={dx:0,dy:0,fire:true,aimX:.7,aimY:.1}
  let calls=0
  const act=createWhorl(design('screen').players[1],5000,()=>{calls++;return a})
  for(let tick=1;tick<13;tick++)assert.equal(act({...f,tick}),a)
  const now={...f,tick:13},reply=act(now)
  assert.notEqual(reply,a)
  assert.deepEqual({...reply,dx:0,dy:0},a)
  assert.equal(act(now),reply)
  assert.equal(calls,13)
  assert.equal(act({...now,tick:14,entities:[]}),a)
})

test('Paired records match their study designs and first seeds replay exactly',()=>{
  const seen=new Set()
  for(const stage of ['screen','fit','repeat','novel','stock','control','ablate']){
    const {rows,stats,players}=load(stage),plan=design(stage)
    assert.deepEqual(plan.tasks,rows.map(r=>r[0]))
    assert.deepEqual(players,plan.players)
    for(const task of plan.tasks)if(!task.seat){
      assert.ok(task.seed>=2078000000&&task.seed<2079000000&&!seen.has(task.seed))
      seen.add(task.seed)
    }
    const [task,games]=rows[0]
    assert.deepEqual(games,players.map(p=>game(model(p),plan.bench[task.enemy],task)))
    for(const [i,value] of stats.entries())assert.deepEqual(value,paired(rows,0,i+1))
  }
})
