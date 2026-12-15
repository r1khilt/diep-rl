import test from 'node:test'
import assert from 'node:assert/strict'
import {forecast} from '../season7/cove/path.js'
import {response} from '../season7/cove/response.js'
import {history} from '../season7/cove/braid.js'
import {createCove} from '../season7/cove/index.js'
import {load,schedule,lines} from '../season7/cove/setup.js'
import {population,ranking,trainJobs} from '../season7/cove/evolve.js'
import {design as initial,play} from '../season7/cove/study.js'
import {design,freeze} from '../season7/cove/trials.js'
import {names,report} from '../season7/cove/report.js'

test('Cove relative direction updates after observation and resets each duel',()=>{
  const p={bias:.1,explore:.25,direct:-.3}
  const a=response()
  assert.equal(a.choose(100,550,1,1,p),1)
  assert.deepEqual(a.snapshot().trials,[0,0,0])
  a.observe(170,700,.65)
  assert.ok(a.snapshot().value[0]<0)
  assert.equal(a.choose(170,700,.65,1,p),-1)
  assert.equal(response().choose(100,550,1,1,p),1)
})
test('Cove learns motion only from delayed matched tracks',()=>{
  const tracker=history()
  const step=t=>tracker.see({tick:t,gridX:0,gridY:0},[{x:100+t*5,y:0}])[0]
  step(1)
  const q=step(2)
  tracker.project(q,5,0,0,true)
  for(let t=3;t<7;t++)step(t)
  assert.equal(tracker.stats().updates,0)
  step(7)
  assert.equal(tracker.stats().updates,1)
  const prior=tracker.stats().updates
  tracker.project(step(8),5,0,0,true)
  step(18)
  assert.equal(tracker.stats().updates,prior)
})
test('A lone square and duplicate delivery preserve pilot output',()=>{
  const a={fire:true,aimX:.1,aimY:.7,dx:0,dy:1}
  const model=load('local')
  let n=0
  const act=createCove(model,3000,()=>{n++;return a})
  for(let tick=0;tick<350;tick++){
    const f={alive:true,tick,gridX:0,gridY:0,healthFraction:1,entities:[
       {x:460,y:0,radius:31,sides:4,color:15}]}
    assert.equal(act(f),a)
    assert.equal(act(f),a)
  }
  assert.equal(n,350)
  assert.equal(act.usage(),0)
})
test('Training populations, paired cases, held actors and study ledger reproduce',()=>{
  const used=new Set()
  function check(tasks){
    for(const q of tasks)if(!q.seat){
      assert.ok(q.seed>=1796500000&&q.seed<1797000000&&!used.has(q.seed))
      used.add(q.seed)
    }
  }
  assert.equal(Object.keys(lines).length,5)
  check(load('probe').map(r=>r[0]))
  const history=load('history')
  for(const [i,q] of history.entries()){
    assert.deepEqual(population(history.slice(0,i)),q.arms)
    assert.deepEqual(ranking(q.arms,q.rows),q.rank)
    assert.deepEqual(trainJobs(i),q.rows.map(r=>r[0]))
    check(trainJobs(i))
  }
  for(const k of names.filter(v=>!['probe','history'].includes(v))){
    const {arms,rows}=load(k)
    const [seed,n,modes,bench,pilot,configs]=(k==='screen'?initial:design)(k)
    const tasks=schedule(seed,n,modes,bench)
    check(tasks)
    assert.deepEqual(tasks,rows.map(r=>r[0]))
    assert.deepEqual(arms,configs)
    if(['repeat','transfer','lighter','ablate','control'].includes(k)){
      const [task,results]=rows[0]
      assert.deepEqual(arms.map(p=>play(task,bench[task.enemy],pilot,p)),results)
    }
  }
  assert.deepEqual(freeze(load('cross')),load('local'))
  assert.deepEqual(report(),{ledger:load('ledger'),metrics:load('report')})
})

test('Cove body predictor learns velocity persistence in the interior only after the horizon',()=>{
  const model=forecast(700)
  model.predict(0,12,200,0,0,6,1,0)
  model.see(10,200,60)
  const before=model.stats().losses.map(a=>a.slice())
  assert.equal(model.stats().updates,0)
  model.see(12,200,72)
  const after=model.stats()
  assert.equal(after.updates,1)
  assert.deepEqual(after.losses[1],before[1])
  assert.ok(after.losses[0][0]>before[0][0])
})
