import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {createAgent} from '../season4/agents.js'
import {size} from '../season7/builds.js'
import {check,match} from '../season7/polar/bench.js'
import {combine} from '../season7/sundial/field.js'
import {audit,replay} from '../season7/overlook/audit.js'
import {panels,players} from '../season7/overlook/recipe.js'
import {observe,tracker,bearing,defaults,target,createOverlook} from '../season7/overlook/index.js'

const shot=(x,y=0)=>({sides:1,color:15,radius:14,x,y})
const frame=(tick,entities=[])=>({tick,entities,gridX:0,gridY:0,alive:true})
test('Overlook recognizes rounded and square bodies without writing to the camera',()=>{
  for(const [sides,radius] of [[1,Math.round(size)],[4,Math.round(size*.9)]]){
    const f=frame(8,[Object.freeze({...shot(460),sides,radius})])
    const orig=structuredClone(f),read=observe()
    const s=read(f)
    assert.ok(s.visible)
    assert.equal(s.body.x,460)
    assert.deepEqual(f,orig)
    assert.equal(read(frame(9)).visible,false)
  }
  const read=observe()
  assert.equal(read(frame(12,[{...shot(50),sides:4,radius:14}])).visible,false)
})
test('Offscreen bearings reject receding, unsupported and impossible tracks',()=>{
  const s={x:0,y:0,t:99},q={x:710,y:0,r:14,dt:1,u:-16,v:0,count:2}
  assert.ok(bearing(s,q,1400).x>=984)
  for(const patch of [{u:10},{count:1},{dt:10},{r:34},{v:52},{x:43}])
    assert.equal(bearing(s,{...q,...patch},1400),undefined)
  assert.equal(bearing(s,q,820),undefined)
  const read=tracker(6000)
  assert.ok(!target(read(frame(8,[shot(805)])),defaults))
  const f=frame(9,[shot(785)]),v=read(f)
  assert.equal(read(f),v)
  assert.equal(target(v,defaults).nx,1)
  assert.ok(!target(read(frame(71)),defaults))
  assert.equal(read(frame(120)).cue,null)
})
test('A repeated or stale frame cannot add interventions or trigger the pilot twice',()=>{
  let calls=0
  const cmd={dx:0,dy:1,aimX:-1,aimY:0,fire:true}
  const act=createOverlook(players.Direct,6000,()=>()=>{calls++;return cmd})
  const x=frame(1,[shot(795)]),y=frame(2,[shot(775)])
  assert.equal(act(x),cmd)
  const out=act(y)
  assert.equal(out.dx,1)
  assert.equal(act(y),out)
  assert.equal(act(x),out)
  assert.equal(calls,2)
  assert.deepEqual(act.overlook(),{used:1,first:2})
  assert.equal(act(frame(3,[{...shot(460),radius:34}])),cmd)
  for(const bad of [{wait:-1},{lag:4},{confidence:2},{memory:150},{phase:'invalid'}])
    assert.throws(()=>createAgent({...players.Direct,overlook:bad},6000),/Overlook/)
})
test('Original nonwins match the full field and include all 431 losses',()=>{
  const data=combine(),p=read('season7/overlook/nonwins.json')
  assert.deepEqual(audit(p,data),{nonwins:645,losses:431,never:14,neverLost:14,hitBefore:63,
    hitAfter:323,track:471,trackEarly:95,gap:125})
  const tasks=data.games.Rapid5.filter(g=>g.result!==1)
  for(const enemy of ['Factory','Predator']){
    const i=tasks.findIndex(g=>g.enemy===enemy)
    assert.ok(i>=0)
    assert.deepEqual(replay(data.spec,tasks[i]),p.rows[i])
  }
  p.rows[0].seat^=1
  assert.throws(()=>audit(p,data))
})
test('The offscreen screen replays changed decisions in both seats',()=>{
  const c=panels.screen,p=read('season7/overlook/screen.json'),games=check(c,p)
  assert.equal(p.usage.jobs,960)
  const k=games.Guard.findIndex((g,i)=>g.result!==games.Rapid5[i].result)
  assert.ok(k>=0)
  for(const j of [k,k^1])
    assert.deepEqual(match(c,games.Guard[j],'Guard'),p.records.Guard[j])
})
test('The follow-up preserves failed settings and uses only four frozen policies',()=>{
  for(const [k,n,wins] of [['outside',768,[167,162,169,169]],['inside',960,[226,209,224,224]],['other',512,[112,117,110,114]]]){
    const c=panels[k],p=read('season7/overlook/'+k+'.json'),games=check(c,p)
    assert.deepEqual(Object.keys(c.players),['Rapid5','Cover','Guard','Early'])
    assert.equal(p.usage.jobs,n)
    assert.deepEqual(Object.values(games).map(v=>v.filter(x=>x.result===1).length),wins)
    for(const id of Object.keys(c.players))assert.deepEqual(c.players[id],players[id])
  }
})
