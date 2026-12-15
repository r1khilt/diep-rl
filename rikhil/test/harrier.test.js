import test from 'node:test'
import assert from 'node:assert/strict'
import {course,createHarrier} from '../season7/harrier/index.js'
import {load,report,rows} from '../season7/harrier/score.js'
import {plan,play,Polar} from '../season7/harrier/run.js'
import {freeze,check} from '../season7/harrier/check.js'
import {refine} from '../season7/harrier/refine.js'
import {stress} from '../season7/transfer/stress.js'
import {rival} from '../season7/bastion/roster.js'

test('Harrier changes course for projected minion crossings',()=>{
  const base={dx:1,dy:0},p={trust:0,risk:5,range:70,screen:0}
  const state={x:0,y:0,a:400,b:0,vx:0,vy:0,u:0,v:0,units:[]}
  const predict=v=>course({...state,units:[{x:90,y:40,u:0,v}]},p,base,900)
  assert.equal(course(state,p,base,900).dx,1)
  assert.ok(predict(0).dy<0)
  assert.ok(predict(-9).dy>0)
})
test('Harrier requires paired camera evidence and deduplicates frames',()=>{
  let count=0
  const base={dx:-1,dy:0,fire:true},bot=createHarrier(load('local'),4000,()=>{count++;return base})
  const f={alive:true,gridX:0,gridY:0,tick:1,entities:[{color:15,radius:31,sides:4,x:400,y:0}]}
  assert.equal(bot(f),base)
  assert.equal(bot(f),base)
  assert.equal(count,1)
  const next={...f,tick:2,entities:[...f.entities,{color:15,radius:17,sides:1,x:90,y:40}]}
  assert.notEqual(bot(next),base)
  assert.equal(bot({...next,tick:6}),base)
})
test('Harrier freezes before new seeds and unseen opponents',()=>{
  const search=load('search'),refined=load('refined'),data=load('check')
  assert.deepEqual(refined.spec,refine(search))
  const harrier=freeze(refined)
  assert.deepEqual(load('local'),{...Polar,harrier})
  assert.deepEqual(data.spec,check(harrier))
  assert.deepEqual(report(data),data.results)
  const seeds=new Set()
  for(const panel of [search,refined,data]){
    const set=new Set(rows(panel).map(r=>r.seed))
    for(const s of set){assert.ok(!seeds.has(s));seeds.add(s)}
  }
  assert.equal(data.spec.enemies.filter(e=>!search.spec.enemies.includes(e)).length,3)
  assert.throws(()=>plan({...data.spec,seed:1440000000}))
})
test('Harrier direct rollouts reproduce both timings, seats and reference harness',()=>{
  const data=load('check'),jobs=plan(data.spec)
  for(const seat of [0,1])for(const rate of ['fast','slow'])for(const name of ['Harrier','Polar']){
    const i=jobs.findIndex(j=>j.seat===seat&&j.rate===rate&&j.name===name)
    assert.deepEqual(play(jobs[i]),data.records[i])
    if(name==='Polar'){
      const {seed,enemy}=jobs[i]
      const r=stress({seed,seat,condition:'open',policies:[Polar,rival[enemy]],
        transport:rate==='fast'?{}:{inputTicks:2,stride:2}})
      assert.deepEqual(data.records[i],[r.result,r.ticks])
    }
  }
})
