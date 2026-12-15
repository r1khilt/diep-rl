import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {duel,options} from '../season6/duel.js'
import {createAgent} from '../season4/agents.js'
import {duelWorker} from '../sim/episode.js'
import {actor,recipe,digest} from '../season7/cascade/config.js'
import {compile,width} from '../season7/cascade/network.js'
import {createCascade,response,delay,window} from '../season7/cascade/index.js'
import {schedule,reduce} from '../season7/cascade/shard.js'
import {schedule as panel,analyze,parity} from '../season7/cascade/evaluate.js'

const c=recipe(),local=read('season7/cascade/local.json'),summary=read('season7/cascade/pilot.json')
const near=(x,y,t=1e-8)=>assert.ok(Math.abs(x-y)<t,x+' != '+y)

test('Export parity, finite predictions and reaction head isolation',()=>{
  const model=local.cascade.model
  const {reference}=summary.training.Cascade.metrics
  assert.equal(digest(model),summary.training.Cascade.modelHash)
  assert.equal(digest(local),summary.modelHash)
  parity(model,reference)
  const next=structuredClone(model)
  for(const layers of next.members){
    layers[2].b[2]+=5
    layers[2].b[3]-=5
  }
  for(const x of reference.x){
    const p=compile(model)(x),q=compile(next)(x)
    assert.equal(p.id,q.id)
    assert.deepEqual(p.mean.slice(0,2),q.mean.slice(0,2))
    assert.notDeepEqual(p.mean.slice(2),q.mean.slice(2))
    assert.ok(p.sd.every(Number.isFinite))
  }
  assert.throws(()=>compile({...model,margin:-1}))
  assert.throws(()=>compile(model)([]))
  assert.throws(()=>compile(model)(Array(width).fill(Infinity)))
  assert.throws(()=>compile({...model,members:[]}))
})

test('Reaction uses future camera displacement in the signed decision frame',()=>{
  const s={nx:1,ny:0,x:10,y:20,rx:300,ry:0,vx:0,vy:3}
  const q={...s,y:24,ry:27*(1-.9**delay)+6}
  near(response(s,1)(q),10)
  near(response(s,-1)(q),-10)
})

test('Every training branch shares a prefix and the no-op matches the entire original continuation',()=>{
  const cfg=recipe('smoke'),tasks=schedule(cfg,2,1).slice(0,3)
  const games=tasks.map(q=>duel({...q,stride:8}))
  const {sample,...keep}=games[0]
  assert.ok(sample.first&&sample.changed===0)
  const control=duel({...tasks[0],stride:8,policies:[cfg.pilot,tasks[0].policies[1]]})
  assert.deepEqual(keep,control)
  const [row]=reduce(games,tasks)
  assert.ok(row.branches[1].changed>0)
  for(const g of games){
    assert.deepEqual(g.sample.first,sample.first)
    assert.deepEqual(g.trace.filter(a=>a[0]<=sample.first.t),keep.trace.filter(a=>a[0]<=sample.first.t))
    assert.ok(!g.sample.changed||g.sample.lastChange<sample.first.t+window)
  }
  games[1].sample.first.x[0]+=.1
  assert.throws(()=>reduce(games,tasks))
})

test('An edited branch returns the identical current Intercept command after the 48-tick window',()=>{
  const cfg=recipe('smoke'),q=schedule(cfg,2,1)[1],w=q.policies[0],other=q.policies[1]
  const make=duelWorker()
  const sim=make(options(q.seed,q.condition),'center',[w.build,other.build])
  const pilot=createAgent(cfg.pilot,3000),opponent=createAgent(other,3000)
  let stock
  const agent=createCascade(w,3000,f=>stock=pilot(f))
  let [f,g]=sim.observe(),post=0
  while(f.alive&&g.alive&&f.tick<q.limit){
    const a=agent(f),first=agent.sample().first
    assert.equal(a,agent(f))
    assert.deepEqual([a.fire,a.dx,a.dy],[stock.fire,stock.dx,stock.dy])
    if(!first||f.tick>=first.t+window){
      assert.equal(a,stock)
      if(first)post++
    }
    ;[f,g]=sim.step([a,opponent(g)])
  }
  assert.ok(post>=64&&agent.sample().changed>0)
})

test('Forcing a fixed expert indefinitely reproduces both original forecast policies',()=>{
  const task=schedule(recipe('smoke'),1,1)[0]
  for(const [fixed,expert] of [[1,c.train.Orbitals],[2,c.train.NoAction]]){
    const run=policy=>duel({...task,limit:385,stride:8,policies:[policy,task.policies[1]]})
    assert.deepEqual(run(actor(c,{fixed})),run(expert))
  }
})

test('No hidden inputs are needed for repeated decisions, and a skipped frame disables further changes',()=>{
  const stock={dx:0,dy:1,fire:true,aimX:.45,aimY:0}
  const agent=createCascade({...local,cascade:{...local.cascade,collect:true}},3000,()=>stock)
  const frame=tick=>{
    const entities=[[34,415,0],[10,375,33],[10,375,-33],[14,365,0]]
      .map(([radius,x,y])=>({color:15,sides:1,radius,x,y}))
    if(tick%16===2)entities.push({color:2,sides:1,radius:14,x:65,y:0})
    return {tick,alive:true,gridX:0,gridY:0,entities,get healthFraction(){throw Error('HUD')},
      get seed(){throw Error('seed')},get enemy(){throw Error('identity')},get seat(){throw Error('seat')}}
  }
  for(let i=0;i<210;i++){
    const f=frame(i),a=agent(f)
    assert.equal(a,agent(f))
    assert.deepEqual([a.dx,a.dy,a.fire],[stock.dx,stock.dy,stock.fire])
    if(i<64)assert.equal(a,stock)
  }
  const s=agent.sample()
  assert.ok(s.picks.reduce((a,b)=>a+b)>=3)
  assert.equal(s.reaction,null)
  assert.equal(s.frames,210)
  const active=s.active
  for(let i=211;i<260;i++)assert.equal(agent(frame(i)),stock)
  assert.equal(agent.sample().active,active)
})

test('Shards preserve triples, both seats, stage separation and whole mode blocks',()=>{
  const full=recipe('full'),tasks=schedule(full,0,64)
  assert.deepEqual(tasks,[...schedule(full,0,23),...schedule(full,23,41)])
  for(let i=0;i<tasks.length;i+=6){
    const group=tasks.slice(i,i+6)
    assert.deepEqual(group.map(q=>q.seat),[0,0,0,1,1,1])
    assert.deepEqual(group.map(q=>q.policies[0].cascade.fixed),[0,1,2,0,1,2])
    for(const q of group){
      assert.equal(q.seed,group[0].seed)
      assert.equal(q.limit,group[0].limit)
      assert.equal(q.policies[0].cascade.start,q.limit-192)
    }
  }
  for(const enemy of Object.values(full.train))for(const mode of full.modes)
    assert.equal(tasks.filter(q=>q.policies[1]===enemy&&q.condition===mode).length,24)
  assert.throws(()=>schedule(full,full.starts,1))
  assert.throws(()=>schedule({...full,seed:1378000000},0,1))
})

test('Stored paired outcomes reproduce scores and inactive controller mismatches are rejected',()=>{
  assert.equal(summary.training.usage.hash,digest(c))
  const spec=summary.confirmation,starts=panel(spec)
  assert.equal(spec.usage.jobs,starts.length*12)
  for(const [id,rows] of Object.entries(spec.returns))
    near(rows.reduce((s,x)=>s+(x+1)/2,0)/rows.length,spec.stats[id].all.points)
  const Intercept=starts.flatMap(t=>[0,1].map(seat=>({...t,seat,result:0,limit:spec.limit,ticks:12})))
  const copy=()=>Intercept.map(g=>({...g,sample:{frames:12,active:0,changed:0,first:null,picks:[0,0,0],reaction:null}}))
  const records={Intercept,Orbitals:Intercept,NoAction:Intercept,Venture:Intercept,Reward:copy(),Cascade:copy()}
  records.Reward[1].result=-1
  assert.throws(()=>analyze(spec,records))
  records.Reward[1].result=0
  records.Reward[2].seat=1
  assert.throws(()=>analyze(spec,records))
})

test('Scaled runs allocate disjoint random streams and emit a complete shard plan',async()=>{
  const {scaled,plan}=await import('../season7/cascade/scale.js')
  const x=scaled(0,4160),y=scaled(1),z=scaled(63)
  assert.ok(x.seed+x.starts<=y.seed&&x.scale.noise+x.starts<=y.scale.noise)
  assert.ok(y.scale.bootstrapSeed-x.scale.bootstrapSeed>=32)
  assert.ok(z.seed+z.starts<=1374000000&&z.scale.noise+z.starts<1377900000)
  assert.ok(z.scale.bootstrapSeed+32<1377950000)
  const q=plan('cascade-r00',x,1024,16)
  assert.equal(q.trainGames,4160*6)
  assert.equal(q.evaluation.games,6144)
  assert.deepEqual(q.shards.map(s=>s.start),[0,1024,2048,3072,4096])
  assert.equal(q.shards.at(-1).count,64)
  assert.equal(q.shards[0].args,'runs/s7/cascade-r00-in.json 0 1024')
  assert.equal(q.shards[0].entry,'cascade/shard')
  assert.throws(()=>scaled(64))
  assert.throws(()=>scaled(2,65))
  assert.throws(()=>plan('bad',x))
  assert.throws(()=>plan('cascade-ok',x,17))
})

test('Pooling protects shared starts, fixed controls and training identity',async()=>{
  const {scaled}=await import('../season7/cascade/scale.js')
  const {aggregate}=await import('../season7/cascade/aggregate.js')
  // Construct a known duplicate set of outcome vectors with distinct
  // synthetic run metadata. Repeating the outcomes must not narrow the CI.
  const make=run=>{
    const copy=structuredClone(summary),c=scaled(run,summary.training.usage.starts)
    copy.training.usage.scale=c.scale
    copy.training.usage.hash=digest(c)
    return copy
  }
  const a=make(0),b=make(1)
  const q=aggregate([a,b],200)
  const s=q.contrasts.all.Intercept
  assert.equal(s.starts,64)
  near(s.point,summary.confirmation.stats.Cascade.all.delta.mean)
  assert.deepEqual(s.fixedRuns,s.resampledRuns)
  assert.equal(s.runSD,0)
  assert.throws(()=>aggregate([a,a],100))
  b.confirmation.seed++
  assert.throws(()=>aggregate([a,b],100))
  b.confirmation.seed--
  const r=b.confirmation.returns.Intercept
  const j=r.findIndex(v=>v!==r[0])
  ;[r[0],r[j]]=[r[j],r[0]]
  assert.throws(()=>aggregate([a,b],100))
})

test('Three complete Cascade replications preserve every seat and model prediction',async()=>{
  const {audit}=await import('../season7/cascade/archive.js')
  const panel=read('season7/cascade/replicas.json')
  assert.deepEqual(audit(panel),{jobs:92160,ticks:50341503})
  assert.equal(panel.pooled.points.Orbitals,.55859375)
  assert.ok(panel.pooled.contrasts.all.Orbitals.byRun.every(v=>v<0))
  assert.ok(panel.pooled.contrasts.all.Orbitals.resampledRuns[1]<0)
  const first=structuredClone(panel)
  first.rows[0].summary.confirmation.returns.Cascade[128]=8
  assert.throws(()=>audit(first))
  panel.rows[1].weights.Cascade=panel.rows[2].weights.Cascade
  assert.throws(()=>audit(panel))
})
