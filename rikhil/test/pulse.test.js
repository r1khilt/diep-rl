import {test} from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {pulse,recognize} from '../season7/pulse/index.js'
import {recipe} from '../season7/pulse/recipe.js'
import {createAgent} from '../season4/agents.js'
import {job} from '../season7/league.js'
import {duel} from '../season6/duel.js'
import {rng} from '../sim/engine.js'
import {init} from '../season4/net.js'
import {controlLayout} from '../season7/memory/legacy.js'
import {schedule} from '../season7/memory/schedule.js'
const spec=recipe(),{pilot}=spec
const body={sides:1,color:15,radius:34,x:230,y:0}
const pellet={...body,radius:10,y:24}
const center={...body,radius:14,x:120}
const state=(tick,...objects)=>({tick,healthFraction:1,alive:true,gridX:0,gridY:0,entities:[body,...objects]})
test('Pulse requires a center and separated wings and expires its recognition',()=>{
  const on=recognize()
  assert.equal(on(state(0,pellet),0),false)
  assert.equal(on(state(1,pellet,{...pellet,y:-24}),1),false)
  assert.equal(on(state(2,center),2),true)
  assert.equal(on(state(220,center),220),false)
  const aim=pulse(pilot.build,3000),a={fire:true,dx:0,dy:-1,aimX:.5,aimY:.5}
  assert.equal(aim(state(1),a,6),a)
  for(let code=0;code<11;code++){
    const b=aim(state(code+2,center,pellet,{...pellet,y:-24}),a,code)
    if(!code)assert.equal(b,a)
    assert.ok(Number.isFinite(b.dx+b.dy+b.aimX+b.aimY))
    assert.ok(Math.abs(b.aimX)<=1&&Math.abs(b.aimY)<=1)
  }
})
test('Pulse uses the unchanged composite pilot for zero actions and collects training samples outside the wrappers',()=>{
  const L=controlLayout(8),weights=init(L,rng(123))
  weights[L.bp]=100
  const memory={scheme:'pulse',legacy:true,hidden:8,stride:32,weights}
  const run=p=>duel(job(p,read('models/dance.json'),627000000,0,'lag',180))
  assert.deepEqual(run({...pilot,memory}),run(pilot))
  const batch=schedule({...spec,batch:2,limit:120}).draw(0,memory)
  const [a,b]=batch.jobs
  assert.equal(a.seed,b.seed)
  assert.deepEqual([a.seat,b.seat],[0,1])
  assert.ok(duel(a).decisions.length>=1)
  assert.throws(()=>createAgent({...pilot,memory:{...memory,scheme:'unknown'}},3000))
})
