import {test} from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {room,snapshot} from '../season7/parity/headless.js'
import {paired} from '../season7/parity/pair.js'
import {delayed} from '../season7/parity/delay.js'

const lineup=['models/kestrel.json','models/orbit.json','models/atlas.json','season7/citadel/adaptive.json']
for(const file of lineup)test('paired local arena capture, commands and health for '+file,()=>{
  const row=paired(910000001,read(file),150)
  assert.deepEqual(row.first,{})
  assert.ok(row.checks>20&&row.damage>0)
  assert.ok(row.finished)
})

test('the public client and simulator agree on view delay, packet execution and movement',()=>{
  const weights=read(lineup[0])
  for(const [i,v] of [[0,0],[2,0],[0,2],[2,3]]){
    assert.deepEqual(delayed(911000001,weights,i,v),{firstDecision:v,flags:v+i+1,moved:v+i+3})
  }
})

for(const file of [lineup[2],lineup[3]])test('fresh and surviving rematches reset the first automatic volley for '+file,()=>{
  const weights=read(file)
  const a=room(912000001,weights,()=>()=>({fire:true,dx:1,aimX:.6}))
  const [human,bot]=a.clients
  assert.equal(a.ms,40)
  const body=c=>c.camera.cameraData.values.player
  const cycle=()=>body(bot).barrels[0].shootCycle
  const initial=cycle().pos
  function opening(number){
    const before=a.observations.length
    assert.equal(a.inspect().round.number,number)
    assert.equal(a.inspect().round.start,a.game.tick)
    assert.equal(cycle().pos,initial)
    assert.equal(body(bot).barrels[0].droneCount,0)
    const start=snapshot(bot)
    assert.equal(start.hp,start.max)
    assert.deepEqual(start.stats,weights.build.stats)
    assert.equal(start.flags,0)
    assert.deepEqual(start.mouse,[0,0])
    const player=snapshot(human)
    assert.equal(player.hp,player.max)
    assert.equal(player.level,45)
    assert.deepEqual(player.stats,[7,7,7,7,5,0,0,0])
    assert.ok(Math.abs(Math.hypot(start.x-player.x,start.y-player.y)-1100)<1e-6)
    a.step()
    assert.equal(a.observations.length,before+1)
    const f=a.observations.at(-1).frame
    assert.equal(f.tick,a.game.tick)
    assert.ok(f.entities.some(o=>o.self))
    assert.equal(f.gridX,Math.round(start.x*start.zoom))
    assert.equal(f.gridY,Math.round(start.y*start.zoom))
    assert.equal(f.healthFraction,1)
    assert.equal(body(bot).barrels[0].droneCount,0)
    assert.equal(snapshot(bot).flags,0)
    a.step()
    assert.equal(body(bot).barrels[0].droneCount,1)
    assert.ok(snapshot(bot).flags&a.e.InputFlags.leftclick)
  }
  function knockOut(client){
    body(client).healthData.health=0
    body(client).destroy()
    a.step()
    assert.equal(a.inspect().round,null)
  }
  assert.equal(a.observations.length,0)
  opening(1)
  const old=body(bot)
  knockOut(human)
  assert.equal(a.inspect().restart,null)
  for(let k=0;k<9;k++)a.step()
  const before=a.observations.length
  for(const header of [a.e.ServerBound.ToRespawn,a.e.ServerBound.Spawn])
    human.onMessage(Uint8Array.of(header,0).buffer,true)
  a.step()
  assert.equal(body(bot),old)
  assert.equal(a.observations.length,before)
  opening(2)
  knockOut(bot)
  const restart=a.game.tick+50,prior=a.observations.length
  assert.equal(a.inspect().restart,restart)
  while(a.game.tick<restart)a.step()
  assert.notEqual(body(bot),old)
  assert.equal(a.observations.length,prior)
  opening(3)
  assert.deepEqual(a.logs.map(g=>g.result),['loss','win'])
  assert.deepEqual(a.inspect().record,{loss:1,win:1,draw:0})
})
