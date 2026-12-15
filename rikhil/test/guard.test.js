import {test} from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {options} from '../season6/duel.js'
import {createAgent} from '../season4/agents.js'
import {duelWorker} from '../sim/episode.js'
import {legal,preset} from '../season7/builds.js'
import {Kestrel} from '../season7/wild/field.js'
import {identify,link} from '../season7/wild/guard/index.js'
const Sweep=read('season7/wild/guard/sweep.json')
const Gale=read('season7/wild/gale.json')

test('Sweep keeps the saved Kestrel build and controllers',()=>{
  const {guard,...original}=Sweep
  assert.deepEqual(original,Kestrel)
  assert.equal(guard.aim,3)
})

test('A visible opposed pair identifies the rotating axis of a hub',()=>{
  const center={x:100,y:90,u:0,v:0,r:24},a={x:100,y:125},b={x:100,y:55}
  assert.equal(identify([center],[a],10),false)
  assert.equal(identify([center],[a,{x:118,y:114}],11),false)
  assert.equal(identify([center],[a,b],12),true)
  assert.ok(Math.abs(center.axis-Math.PI/2)<1e-6)
  const later={x:70,y:90,r:24}
  link([later],[center],3)
  assert.equal(later.u,-10)
  assert.equal(later.born,12)
  assert.equal(later.axis,center.axis)
})

test('Guard holds repeated frames and corrects aim or movement against Skimmer',()=>{
  const make=duelWorker()
  const sim=make(options(837400000,'lag'),'arena',[Sweep.build,Gale.build])
  const control=createAgent(Kestrel,3000),a=createAgent(Sweep,3000)
  const shifted=createAgent(Sweep,3000),enemy=createAgent(Gale,3000)
  let [f,g]=sim.observe(),adjustments=0
  for(let t=0;t<195;t++){
    if(f&&!f.alive||g&&!g.alive)break
    const before=structuredClone(f)
    const action=a(f),base=control(f)
    assert.deepEqual(f,before)
    assert.deepEqual(a(f),action)
    if(f){
      const {alive,gridX,gridY,tick,entities,healthFraction}=f
      assert.deepEqual(shifted({alive,gridX,gridY,tick:tick+1467,entities,healthFraction}),action)
      if(action.aimX!==base.aimX||action.dx!==base.dx)adjustments++
    }
    ;[f,g]=sim.step([action,enemy(g)])
  }
  assert.ok(adjustments>20)
})

test('Guard preserves Kestrel actions against all other legal classes in sample games',()=>{
  const make=duelWorker()
  for(const id of legal){
    if(id===54)continue
    const sim=make({side:3000,seed:837500000+id},'arena',[Sweep.build,preset(id)])
    const base=createAgent(Kestrel,3000),candidate=createAgent(Sweep,3000)
    let [f,g]=sim.observe()
    for(let t=0;t<68&&f.alive&&g.alive;t++){
      const a=candidate(f)
      assert.deepEqual(a,base(f),'class '+id+' at tick '+t)
      ;[f,g]=sim.step([a,{aimX:-.5,fire:true}])
    }
  }
})
