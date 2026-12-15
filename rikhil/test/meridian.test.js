import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {digest,design,schedule} from '../season7/matched.js'
import {crossed,mirror,Compass,Signal,Meridian,hardInput} from '../season7/meridian/recipe.js'
import {Beacon,stress} from '../season7/beacon/recipe.js'
import {duelWorker} from '../sim/episode.js'
import {createAgent} from '../season4/agents.js'

test('Four cells isolate the same learned forecast and the same measured clock',()=>{
  const {intercept}=read('season7/intercept/local.json')
  const {adapt}=read('season7/adapt/flip.json')
  const {breakwater,...pilot}=Beacon
  assert.deepEqual(Signal,{...Beacon,intercept})
  assert.deepEqual(Compass,{...pilot,meridian:{adapt}})
  assert.deepEqual(Meridian,{...pilot,meridian:{adapt,intercept}})
  assert.equal(new Set(Object.values(crossed).map(digest)).size,4)
  assert.equal(schedule(design(mirror)).length,5120)
  for(const id of Object.keys(crossed)){
    assert.deepEqual(hardInput(id).bench,stress.bench)
    assert.deepEqual(hardInput(id).modes,stress.modes)
  }
})
test('Regular half-rate cameras preserve Snap with every combination',()=>{
  const actor=read('season7/flank/direct.json')
  const sim=duelWorker()({seed:1202000000,side:3000},'center',[Beacon.build,actor.build])
  const {breakwater,...snap}=Beacon
  const make=p=>createAgent(p,3000),a=make(snap),b=make(actor),pilots=Object.values(crossed).map(make)
  let [f,g]=sim.observe(),pair,calls=0
  for(let i=0;i<360&&f.alive&&g.alive;i++){
    if(i%2===0){
      pair=[a(f),b(g)]
      for(const p of pilots){
        assert.deepEqual(p(f),pair[0])
        assert.deepEqual(p(f),pair[0])
      }
      calls++
    }
    ;[f,g]=sim.step(pair)
  }
  assert.ok(calls>40)
})
test('Combined policy uses the exact forecast weights on full-rate frames',()=>{
  const other=read('models/tidal.json')
  const sim=duelWorker()({seed:1202000003,side:3000},'center',[Beacon.build,other.build])
  const a=createAgent(Compass,3000),b=createAgent(other,3000)
  const trained=createAgent(Meridian,3000),shift=createAgent(Meridian,3000)
  let [f,g]=sim.observe(),changes=0
  for(let i=0;i<650&&f.alive&&g.alive;i++){
    const out=trained(f),base=a(f)
    assert.deepEqual(shift({...f,tick:f.tick+713}),out)
    assert.deepEqual([out.dx,out.dy,out.fire],[base.dx,base.dy,base.fire])
    changes+=Number(out.aimX!==base.aimX||out.aimY!==base.aimY)
    ;[f,g]=sim.step([out,b(g)])
  }
  assert.ok(changes>0)
})
