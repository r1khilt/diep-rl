import {test} from 'node:test'
import assert from 'node:assert/strict'
import {regular,action} from '../season7/flux/index.js'
import {recipe} from '../season7/flux/recipe.js'
import {schedule} from '../season7/memory/schedule.js'
import {read} from '../season6/common.js'
import {createAgent} from '../season4/agents.js'
import {duelWorker} from '../sim/episode.js'
import {options} from '../season6/duel.js'
import {rng} from '../sim/engine.js'

test('Regular sampling requires five consecutive gaps, ignores repeats and rejects jitter',()=>{
  for(const offset of [0,16105]){
    const clock=regular()
    assert.deepEqual([0,2,4,4,6,8,10,12,13,15,17,19,21,23,25].map(t=>clock(t+offset)),
      [false,false,false,false,false,false,true,true,false,false,false,false,false,false,false])
  }
  const full=regular()
  for(let i=0;i<48;i++)assert.equal(full(i),false)
})
test('Greedy Q choices compare with the unchanged pilot and report exact exploration probabilities',()=>{
  const q=[.25,.3,.23],draw=rng(100)
  assert.equal(action(q,null,{}).code,1)
  assert.equal(action(q,null,{margin:.06}).code,0)
  for(let i=0;i<100;i++){
    const {code,logp}=action(q,draw,{epsilon:.3})
    assert.ok(Math.abs(Math.exp(logp)-(code===1?.8:.1))<1e-6)
  }
  assert.throws(()=>action(q,null,{epsilon:-1}))
})
test('All learning methods face the same pilots, seats, starts and arrival layouts',()=>{
  const {draw}=schedule(recipe())
  const a=draw(123,{scheme:'flux'}),b=draw(123,{scheme:'flux',q:{epsilon:.7}})
  assert.deepEqual(a.scales,b.scales)
  assert.ok(a.jobs.some(g=>g.condition==='arrival'))
  for(const [i,job] of b.jobs.entries()){
    delete job.policies[0].memory.q
    assert.deepEqual(job,a.jobs[i])
    assert.equal(job.seat,i%2)
    assert.equal(job.seed,624000000+32*123+(i>>1))
  }
})
test('Frozen Pulse remains unchanged at full cadence and gains effective overrides at constant stride two',()=>{
  const p=read('models/pulse.json'),{memory,...k}=p
  const make=duelWorker()
  let diffs=0
  for(const step of [1,2]){
    const sim=make(options(625010000,'standard'),'center',[k.build,k.build])
    const a=createAgent(p,3000),b=createAgent({...p,memory:{...memory,scheme:'flux'}},3000)
    const enemy=createAgent(k,3000),ref=createAgent(k,3000)
    let [f,g]=sim.observe(),pair
    for(let t=0;t<1050&&f.alive&&g.alive;t++){
      if(t%step===0){
        const x=a(f),y=b(f),z=ref(f)
        if(step===1)assert.deepEqual(x,y)
        else{
          if(x.aimX!==y.aimX||x.aimY!==y.aimY)diffs++
          assert.deepEqual(x,z)
        }
        pair=[x,enemy(g)]
      }
      ;[f,g]=sim.step(pair)
    }
  }
  assert.ok(diffs>0)
})
test('A memory actor over a guarded pilot reports one training sample per decision',()=>{
  const spec=recipe(),memory={...read('models/pulse.json').memory,scheme:'flux',q:{epsilon:.3},explore:3}
  const actor=createAgent({...spec.pilot,memory},3000)
  const sim=duelWorker()(options(625020000,'arrival'),'arrival',[spec.pilot.build,spec.rivals[0].build])
  actor(sim.observe()[0])
  const decision=actor.pull()
  assert.equal(decision.x.length,296)
  assert.ok(Number.isFinite(decision.logp)&&Number.isFinite(decision.value))
  assert.equal(actor.pull(),undefined)
})
