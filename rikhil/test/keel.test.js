import assert from 'node:assert/strict'
import test from 'node:test'
import {duelWorker} from '../sim/episode.js'
import {createKeel,groups,defaults} from '../season7/keel/index.js'
import {bastion,plan,match,unpack} from '../season7/keel/pool.js'
import {load} from '../season7/keel/select.js'
import {replay} from '../season7/keel/replay.js'

const body={color:15,x:600,y:60,sides:4,radius:31}
const unit={color:15,x:450,y:100,sides:1,radius:17}
const round={color:15,x:440,y:80,sides:1,radius:34}
const frame=(tick,entities)=>({alive:true,tick,gridX:0,gridY:0,healthFraction:1,entities})
const base={aimX:0,aimY:1,fire:true,dx:-1,dy:0}
test('Keel needs a Factory signature, bypasses regular stride two and leaves frozen frames untouched',()=>{
  const make=()=>createKeel(load('local'),4000,()=>base)
  for(const objects of [[],[body],[unit],[body,round,unit]]){
    const bot=make()
    for(const t of [0,1,2,4,7,8])assert.equal(bot(frame(t,objects)),base)
  }
  const half=make(),full=make()
  for(const t of [0,2,4,6,8])assert.equal(half(frame(t,[body,unit])),base)
  const f=frame(1,[body,unit]),frozen=structuredClone(f)
  assert.equal(full(frame(0,[body,unit])),base)
  const a=full(f)
  assert.notEqual(a.dx,base.dx)
  assert.equal(full(f),a)
  assert.deepEqual(f,frozen)
  assert.equal(full(frame(4,[round,unit,body])),base)
  assert.equal(full(frame(5,[unit,body])),base)
  assert.throws(()=>createKeel({...bastion,build:{tank:52,stats:bastion.build.stats},keel:{}},4000,()=>base))
})
test('Keel infers firing windows from source timestamps, including wraparound',()=>{
  assert.deepEqual(groups({broken:false,group:4,active:true},17,defaults),[[4,1]])
  assert.deepEqual(groups({broken:false,active:false},20,defaults),[])
  const q=groups({broken:true,offset:2},12,defaults)
  assert.ok(q.length>=2)
  assert.equal(q.find(([g])=>g===0)[1],1)
  assert.deepEqual(groups({broken:true,offset:2},28,defaults),q)
})
test('Keel qualification and paired check reproduce all reported counts from fresh starts',()=>{
  const q=replay()
  assert.deepEqual(q.usage,{jobs:9656,ticks:2070398})
  assert.equal(q.confirmation.repeat.All.delta.mean,16.5/1536)
  for(const key of ['full','broken','repeat']){
    const {delta,adjusted}=q.confirmation[key].All
    assert.equal(delta.starts,key==='repeat'?384:120)
    assert.ok(adjusted[0]<=delta.lo&&adjusted[1]>=delta.hi)
  }
  for(const [name,r] of Object.entries(q.checks)){
    if(name==='Factory-base'||name==='Factory-combined')assert.ok(r.changed>0)
    else assert.equal(r.changed,0)
  }
})
test('Keel replays representative real matches with the frozen model',()=>{
  const sim=duelWorker(),keel=load('params'),seeds=new Set()
  for(const panel of [load('probe'),load('charge'),load('gaps'),load('full'),load('broken'),...Object.values(load('confirm')),load('repeat')]){
    const jobs=plan(panel.settings)
    for(const seed of new Set(jobs.map(g=>g.seed))){
      assert.ok(!seeds.has(seed))
      seeds.add(seed)
    }
    const name=panel.configs.Keel?'Keel':Object.keys(panel.configs).at(-1)
    const records=panel.results[name].records
    assert.throws(()=>unpack(jobs,records.slice(1)))
    for(const i of [0,jobs.length-1])assert.deepEqual(match(sim,panel.configs[name],jobs[i]),records[i])
  }
  assert.throws(()=>plan({...load('probe').settings,seed:1359999999}))
  assert.deepEqual(keel,load('local').keel)
})
