import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {createAgent} from '../season4/agents.js'
import {duel} from '../season6/duel.js'
import {duelWorker} from '../sim/episode.js'
import {legal,preset} from '../season7/builds.js'
import {job} from '../season7/league.js'
import {arms,width,choose} from '../season7/duelist/index.js'
import {fit,utility} from '../season7/duelist/learn.js'

const pilot=read('models/kestrel.json'),seed=879900000
const policy=duelist=>({...pilot,duelist})

test('The whole-option controller preserves Kestrel exactly on its baseline, and rejects a new build',()=>{
  for(const [i,mode] of ['open','arena','standard','lag'].entries()){
    const play=p=>duel({...job(p,pilot,seed+i,0,mode,145),stride:5})
    assert.deepEqual(play(pilot),play(policy({constant:0})))
    if(mode==='lag')assert.deepEqual(play(pilot),play(policy({constant:4})))
  }
  assert.throws(()=>createAgent({...policy({}),build:preset(42)},3000),/Kestrel/)
})

test('No visible fan means no intervention across 47 legal alternative classes',()=>{
  const make=duelWorker()
  for(const id of legal.filter(k=>k!==42)){
    const enemy={build:preset(id),pilot:{}}
    const sim=make({side:3000,seed:seed+100+id},'center',[pilot.build,enemy.build])
    const plain=createAgent(pilot,3000),act=createAgent(policy({constant:4,collect:true}),3000)
    const rival=createAgent(enemy,3000)
    let [f,g]=sim.observe()
    for(let i=0;i<115&&f.alive&&g.alive;i++){
      const a=act(f)
      assert.deepEqual(a,plain(f),'Different command against '+id)
      assert.equal(act.pull(),undefined)
      ;[f,g]=sim.step([a,rival(g)])
    }
  }
})

test('All seven choices receive the same public opening vector and take one decision',()=>{
  const list=arms.map((a,constant)=>duel(job(policy({constant,collect:true}),pilot,seed+1,1,'arena',210)))
  const ref=list[0].decisions[0]
  assert.equal(ref.x.length,width)
  assert.ok(ref.x.every(Number.isFinite))
  assert.ok(ref.t>=80)
  for(const [k,q] of list.entries()){
    assert.equal(q.decisions.length,1)
    assert.deepEqual(q.decisions[0],{...ref,code:k})
  }
})

test('A shifted clock and repeated messages leave opening fingerprints and commands unchanged',()=>{
  const make=duelWorker(),p=policy({constant:6,collect:true})
  const sim=make({seed:seed+5,side:3000},'center',[pilot.build,pilot.build])
  const a=createAgent(p,3000),b=createAgent(p,3000),r=createAgent(pilot,3000)
  let [f,g]=sim.observe(),taken=0
  while(f.alive&&g.alive&&f.tick<180){
    const action=a(f),copy={...structuredClone(f),tick:f.tick+3729}
    assert.deepEqual(b(copy),action)
    const d=a.pull()
    assert.deepEqual(b.pull(),d)
    if(d)taken++
    assert.deepEqual(b(copy),action)
    assert.equal(b.pull(),undefined)
    ;[f,g]=sim.step([action,r(g)])
  }
  assert.equal(taken,1)
})

test('Paired terminal preference trees learn opposite movement responses and ignore evaluation labels',()=>{
  const c={pilot,duelist:{},seed,trees:50,minLeaf:8,depth:4,risk:.1,threshold:.01,shrink:8,codes:[1,2],draw:.035}
  const x=v=>Array(width).fill(v)
  const rows=Array.from({length:200},(_,i)=>{
    const sign=i%2?1:-1
    return {seed:seed+1000+(i>>1),x:x(sign),outcomes:{0:0,1:sign,2:-sign}}
  })
  const q=fit(c,rows)
  const model=q.model.duelist.model
  assert.equal(choose(model,x(1)),1)
  assert.equal(choose(model,x(-1)),2)
  assert.deepEqual(fit(c,rows.map(r=>({...r,enemy:'unknown',mode:'lag'}))),q)
  const tied=fit(c,rows.map(r=>({...r,outcomes:{0:0,1:0,2:0}})))
  assert.equal(choose(tied.model.duelist.model,x(1)),0)
  assert.ok(utility(1,c.draw)>utility(0,c.draw)&&utility(0,c.draw)>utility(-1,c.draw))
})

test('Saved option outcomes reconstruct the complete paired schedule and cross-arm intervals',async()=>{
  const {interval}=await import('../season7/stats.js')
  const {transitions}=await import('../season7/duelist/diagnose.js')
  const fixture=read('season7/duelist/confirmation.json')
  const {seed,n,opponents,modes,games,scores}=fixture
  const rows=id=>games[id].map(([result,code],i)=>{
    const k=Math.floor(i/(2*opponents.length))
    return {result,code,seed:seed+k,seat:i%2,condition:modes[k%modes.length],enemy:opponents[Math.floor(i/2)%opponents.length]}
  })
  for(const id of Object.keys(games)){
    const series=rows(id)
    assert.equal(series.length,n*modes.length*opponents.length*2)
    assert.equal(series.filter(g=>g.result===1).length,scores[id].w)
    assert.equal(series.filter(g=>g.result===-1).length,scores[id].l)
    for(const [other,expected] of Object.entries(scores[id].versus)){
      assert.deepEqual(interval(series,rows(other),4000,seed),expected)
    }
  }
  assert.deepEqual(transitions(rows('learned'),rows('Kestrel'),seed),fixture.delta)
  const model=read('season7/duelist/local.json'),fixed=read('season7/duelist/surge.json')
  assert.equal(fixed.duelist.constant,fixture.fixed)
  for(const [id,w] of [['fixed',fixed],['learned',model]]){
    const first=duel(job({...w,duelist:{...w.duelist,collect:true}},pilot,seed,0,modes[0],fixture.limit))
    assert.equal(first.result,games[id][0][0])
    assert.equal(first.decisions?.[0]?.code??null,games[id][0][1])
  }
})

test('Shadow requires a repeated angular mismatch and enough visible own health',async()=>{
  const {allow}=await import('../season7/duelist/shadow.js')
  const x={n:20,outliers:2,error:.07}
  assert.equal(allow(x,.5),true)
  assert.equal(allow(x,.44),false)
  assert.equal(allow({...x,n:7},1),false)
  assert.equal(allow({...x,outliers:1},1),false)
  assert.equal(allow({...x,error:.04},1),false)
  assert.equal(allow({...x,n:35},1),false)
  const model=read('season7/duelist/shadow.json')
  const {shadow,...options}=model.duelist
  assert.equal(shadow,true)
  assert.deepEqual(options,read('season7/duelist/local.json').duelist)
  const v={...model,duelist:{...model.duelist,collect:true}}
  const first=duel(job(v,pilot,seed+1,1,'arena',250))
  const d=first.decisions[0]
  assert.ok(d.evidence.n>0)
  assert.equal(d.code,0)
  assert.deepEqual(first.hp,duel(job(pilot,pilot,seed+1,1,'arena',250)).hp)
})

test('The loss-averse metric preserves starts and treats each loss as two wins',async()=>{
  const {pairedRisk}=await import('../season7/duelist/risk.js')
  const base=[0,1,2,3].map(i=>({result:0,condition:'arena',enemy:'Cross',seed:seed+(i>>1),seat:i%2}))
  const scores=[1,-1,0,1]
  const other=base.map((r,i)=>({...r,result:scores[i]}))
  const q=pairedRisk(other,base,seed)
  assert.equal(q.starts,2)
  assert.equal(q.mean,0)
  assert.equal(q.lo,-.5)
  assert.equal(q.hi,.5)
  assert.throws(()=>pairedRisk(other,base.toReversed(),seed))
})

test('The independent Shadow and pooled results reconstruct from the compact fixtures',async()=>{
  const {pool,restore,decision}=await import('../season7/duelist/verify.js')
  const {assess}=await import('../season7/duelist/risk.js')
  const {transitions}=await import('../season7/duelist/diagnose.js')
  const {summarize}=await import('../season7/league.js')
  const first=read('season7/duelist/confirmation.json'),second=read('season7/duelist/verification.json')
  const records=restore(second)
  const scores=Object.fromEntries(Object.entries(records).map(([id,q])=>[id,summarize(q.map(r=>({...r,ticks:0})))]))
  assert.deepEqual(decision(scores),second.decision)
  assert.deepEqual(assess({...second,records}),second.risk)
  assert.deepEqual(transitions(records.Shadow,records.Kestrel,second.seed),second.vsPilot)
  assert.deepEqual(transitions(records.Shadow,records.Duelist,second.seed),second.vsDuelist)
  assert.deepEqual(pool(first,second),second.combined)
  for(const [i,g] of records.Shadow.entries()){
    const chosen=g.code?records.Duelist[i]:records.Kestrel[i]
    assert.deepEqual(g,chosen)
  }
})
