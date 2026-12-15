import {test} from 'node:test'
import assert from 'node:assert/strict'
import {duelWorker} from '../sim/episode.js'
import {duel} from '../season6/duel.js'
import {createAgent} from '../season4/agents.js'
import {build,legal,preset,route,types} from '../season7/builds.js'
import {opponents,make,pairs,ranking} from '../season7/league.js'
import {policyLayout} from '../season7/tactics.js'
import {advantages} from '../season7/returns.js'
import {cadence} from '../season7/pilot.js'
import {read} from '../season6/common.js'
const net={weights:new Float32Array(policyLayout().size)}
test('Open class builds are reachable, spend exactly 33 points and obey per-class stat caps',()=>{
  assert.equal(legal.length,48)
  assert.equal(legal.filter(i=>types[i].levelRequirement===45).length,31)
  assert.deepEqual(route(12),[0,6,11,12])
  for(const id of legal){
    const path=route(id)
    assert.equal(path[0],0)
    assert.equal(path.at(-1),id)
    for(let i=1;i<path.length;i++)assert.ok(types[path[i-1]].upgrades.includes(path[i]))
    assert.equal(preset(id).stats.reduce((a,b)=>a+b),33)
  }
  for(const id of [-1,16,27,30,45,46,47,53,56])assert.throws(()=>build(id),RangeError)
  assert.throws(()=>build(51,[7,7,7,7,5,0,0,0]))
  assert.throws(()=>build(12,[7,7,7,7,7,0,0,0]))
  assert.throws(()=>duel({seed:1,policies:[{...opponents.Spread,build:{tank:16}},opponents.Tempo]}))
})
test('Each class starts at full health and can play from its own camera with or without PPO',()=>{
  const makeSim=duelWorker()
  for(const id of legal){
    const p=make(id),sim=makeSim({side:3000,seed:21800000+id},'center',[p.build])
    const bots=[createAgent(p,3000),createAgent({...p,brain:net},3000)]
    const shifted=createAgent(p,3000)
    assert.deepEqual(bots[0](null),{})
    let frames=sim.observe()
    assert.equal(frames[0].tank,id)
    assert.deepEqual(frames[0].stats,p.build.stats)
    assert.equal(frames[0].points,0)
    assert.equal(frames[0].healthFraction,1)
    for(let i=0;i<15&&frames[0].alive;i++){
      const f=structuredClone(frames[0]),a=bots[0](f)
      assert.deepEqual(f,frames[0])
      assert.deepEqual(bots[0](f),a)
      assert.deepEqual(bots[1](f),a)
      assert.deepEqual(shifted({...f,tick:f.tick+831}),a)
      frames=sim.step([a,{fire:true,dx:-1}])
    }
  }
})
test('Shot groups follow the public cycle, including both staggered fans',()=>{
 const p=cadence(14,7),s=cadence(42,7)
 assert.deepEqual([0,3,6,8,11,14].map(p),[0,Math.PI/8,Math.PI/4,0,Math.PI/8,Math.PI/4])
 assert.deepEqual([3,6,8,11,14,19].map(t=>Math.round(s(t)*180/Math.PI)),[15,30,45,60,75,15])
})
test('Training uses finite, repeatable PPO samples in both seats and sends no labels to inference',()=>{
 const a={...opponents.Overlord,brain:{...net,explore:34853}}
 const games=pairs(a,opponents.Tempo,21800100,2,'lag',300).map(duel)
 for(const [i,g] of games.entries()){
   assert.equal(g.seat,i%2)
   assert.ok(g.decisions.length)
   for(const r of g.decisions){
     assert.equal(r.x.length,policyLayout().inputs)
     assert.ok(r.x.every(Number.isFinite))
     assert.equal(r.hp.length,2)
     assert.ok(r.code>=0&&r.code<70)
   }
 }
 const batch=advantages(games,games.map(()=>[138,138]))
 assert.equal(batch.obs.length,batch.act.length*42)
 assert.ok(batch.adv.every(Number.isFinite))
 assert.ok(Math.abs(batch.adv.reduce((s,n)=>s+n))<1e-5)
 const b={...a,brain:net}
 const r=duel({seed:21800200,seat:1,policies:[b,opponents.Annihilator]})
 assert.ok(!r.decisions)
 assert.deepEqual(r,duel({seed:21800200,seat:1,policies:[opponents.Overlord,opponents.Annihilator]}))
 assert.deepEqual(games,pairs(a,opponents.Tempo,21800100,2,'lag',300).map(duel))
})
test('Published opening round robin pairs every opponent and counts both sides once',()=>{
 const {round,screen}=read('dashboard/s7-field.json')
 assert.equal(round.length,153*3)
 assert.equal(screen.length,87)
 assert.equal(new Set(screen.map(r=>r.build.tank)).size,48)
 for(const m of ['standard','arena','lag']){
   const panel=round.filter(r=>r.condition===m)
   assert.equal(new Set(panel.map(r=>[r.a,r.b].sort().join())).size,153)
   for(const r of panel)assert.equal(r.w+r.l+r.d,24)
 }
 const standings=ranking(round)
 assert.equal(standings.length,18)
 assert.equal(standings[0].name,'Annihilator')
 assert.equal(standings[0].w,913)
 assert.equal(standings.reduce((s,r)=>s+r.games,0),22032)
})
