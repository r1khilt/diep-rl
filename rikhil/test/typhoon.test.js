import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createAgent} from '../season4/agents.js'
import {duelWorker} from '../sim/episode.js'
import {options} from '../season6/duel.js'
import {read} from '../season6/common.js'
import {build} from '../season7/builds.js'
import {Gale,variants,enemies} from '../season7/typhoon/variants.js'
import {spray,spiral} from '../season7/typhoon/spiral.js'

test('Each Typhoon opening is a legal fixed Skimmer build',()=>{
  for(const q of Object.values(variants)){
    assert.equal(q.build.tank,54)
    assert.deepEqual(build(54,q.build.stats),q.build)
  }
})
test('Switching spin mirrors the carrier pattern and reverses the better side',()=>{
  const a=spray(6,1),b=spray(6,-1)
  assert.equal(a.length,b.length)
  for(let i=0;i<a.length;i++){
    assert.equal(a[i].r,b[i].r)
    assert.ok(Math.abs(a[i].angle+b[i].angle)<1e-10)
  }
  const solve=spiral(6)
  const run=s=>solve({x:0,y:0,tx:510,ty:200*s,vx:1,vy:4*s,ux:0,uy:0,edge:660},
    {centerWeight:1,future:.5,reverse:true})
  assert.ok(Math.abs(run(1).angle+run(-1).angle)<1e-8)
  assert.equal(run(1).alternate,!run(-1).alternate)
})
test('No private state, no duplicate-frame updates and valid controls',()=>{
  const makeSim=duelWorker()
  for(const [i,id] of ['Coast','Spray','Safe','Wall','Kite'].entries()){
    const w=variants[id],enemy=i%2?enemies.Citadel:enemies.Sweep
    const sim=makeSim(options(890990000+i,'standard'),'arena',[w.build,enemy.build])
    const a=createAgent(w,3000),b=createAgent(w,3000),other=createAgent(enemy,3000)
    const base=createAgent(Gale,3000)
    let [f,g]=sim.observe(),changed=0
    for(let t=0;t<130&&f.alive&&g.alive;t++){
      const before=structuredClone(f)
      const action=a(f),ref=base(f)
      assert.deepEqual(f,before)
      const {gridX,gridY,tick,alive,entities,healthFraction}=f
      assert.deepEqual(b({gridX,gridY,tick:tick+447,alive,entities,healthFraction}),action)
      assert.deepEqual(a(f),action)
      assert.ok([action.aimX,action.aimY].every(v=>Number.isFinite(v)&&Math.abs(v)<=1))
      assert.ok([action.dx,action.dy].every(v=>Number.isInteger(v)&&Math.abs(v)<=1))
      if(action.dx!==ref.dx||action.dy!==ref.dy||action.aimX!==ref.aimX)changed++
      ;[f,g]=sim.step([action,other(g)])
    }
    assert.ok(changed>0,id)
  }
})
test('Factory-only controller leaves other samples byte-identical to Gale',()=>{
  const makeSim=duelWorker(),policy=read('season7/typhoon/sail.json')
  assert.deepEqual(policy,variants.Sail)
  for(const [i,id] of ['Sweep','Kestrel','Snow'].entries()){
    const enemy=enemies[id],sim=makeSim(options(890991000+i,i===1?'lag':'standard'),'arena',[Gale.build,enemy.build])
    const ctrl=createAgent(policy,3000),base=createAgent(Gale,3000),opponent=createAgent(enemy,3000)
    let [f,g]=sim.observe()
    for(let t=0;t<160;t++){
      if(f&&!f.alive||g&&!g.alive)break
      const a=ctrl(f)
      assert.deepEqual(a,base(f))
      ;[f,g]=sim.step([a,opponent(g)])
    }
  }
})

test('Sail actually activates on the visible square body in a Citadel game',()=>{
  const makeSim=duelWorker()
  const sim=makeSim(options(890992000,'standard'),'arena',[Gale.build,enemies.Citadel.build])
  const typhoon=createAgent(variants.Sail,3000),base=createAgent(Gale,3000),other=createAgent(enemies.Citadel,3000)
  let [f,g]=sim.observe(),switched=false
  for(let t=0;t<180&&f.alive&&g.alive;t++){
    const a=typhoon(f),b=base(f)
    if(a.dx!==b.dx||a.dy!==b.dy)switched=true
    ;[f,g]=sim.step([a,other(g)])
  }
  assert.equal(switched,true)
})
