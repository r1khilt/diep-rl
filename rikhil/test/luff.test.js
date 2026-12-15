import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {rng} from '../sim/engine.js'
import {digest} from '../season7/matched.js'
import {match} from '../season7/polar/bench.js'
import {schedule,verify,hydrate} from '../season7/tandem/collect.js'
import {play} from '../season7/tandem/game.js'
import {unpack} from '../season7/tandem/archive.js'
import {score,analyze} from '../season7/tandem/evaluate.js'
import {config,stages} from '../season7/luff/recipe.js'
import {createLuff,names} from '../season7/luff/index.js'
import {divide,examples,forest} from '../season7/luff/fit.js'
import {values,state} from '../season7/luff/tree.js'
import {dataset,deployed} from '../season7/luff/evaluate.js'
import {verify as verifyModel} from '../season7/luff/data.js'
const get=k=>read('season7/luff/'+k+'.json')

test('Luff collection uses unique layout and seat pairs and exact roster hashes',()=>{
  const used=new Set()
  for(const key of Object.keys(stages)){
    const c=config(key),total=c.n*c.conditions.length*Object.keys(c.bench).length*2
    for(let i=0;i<c.parts;i++){
      const spec=config(key,i),jobs=schedule(spec)
      assert.equal(jobs.length,total/c.parts)
      const {pilot,bench,router,...rest}=spec
      const wire={...rest,hash:digest(spec)}
      assert.deepEqual(hydrate(wire,{pilot,router,bench}),spec)
      if(!i)assert.throws(()=>hydrate(wire,{pilot,router:{...router,warm:0},bench}))
      for(const q of jobs){
        const k=2*q.seed+q.seat
        assert.ok(!used.has(k))
        used.add(k)
      }
    }
  }
  for(const seed of [102000000,1800000000,1905000000,1920000000])
    assert.throws(()=>schedule({...config('smoke'),seed}))
})

test('All eleven continuations branch on the same delivered camera history',()=>{
  const c=config('smoke'),p=get('fixture')
  assert.equal(names.length,11)
  assert.equal(verify(c,p).jobs,88)
  const task=schedule(c)[0]
  const {history,at,rows}=p.records[0]
  for(const [code,row] of rows.entries()){
    const game=play(c,task,code,'stock')
    assert.deepEqual(game,{history,at,row})
  }
  p.records[1].rows.pop()
  assert.throws(()=>verify(c,p))
})

test('Honest trees separate opening seeds at the root, including both seats',()=>{
  const p=get('fixture'),data=examples(p.records)
  const [a,b]=divide(data,rng(1959000032))
  assert.equal(a.length,4)
  for(const x of a)assert.ok(!b.some(y=>y.seed===x.seed))
  assert.throws(()=>examples([...p.records,p.records[0]]))
  const trees=forest(data,{trees:6})
  assert.deepEqual(trees,forest(data,{trees:6}))
  const seq=unpack(p.records[0].history)
  assert.equal(state(seq).length,102)
  for(const q of values(trees,seq)){
    assert.equal(q.length,names.length)
    assert.equal(q[0],0)
    assert.ok(q.every(x=>Math.abs(x)<=2))
  }
  assert.throws(()=>state([]))
  assert.throws(()=>createLuff({warm:0},4000,()=>({}),7))
})

test('Frozen tree and recurrent policies replay real decisions in both seats',()=>{
  const p=get('dev'),spec=dataset('dev','pilot'),model=get('pilot')
  const {counts,parity}=verifyModel('pilot',model)
  assert.deepEqual([counts.records,counts.jobs,counts.informative],[256,2206,129])
  assert.equal(parity.probes,90)
  assert.ok(parity.worst<1e-6)
  const {rows}=score(spec,p)
  for(const name of ['Paired','Forest','Hook']){
    const id=rows[name].findIndex(g=>g.code>0)
    assert.ok(id>=0)
    const c={...spec,players:{[name]:deployed(spec,name)}}
    for(const j of [id,id^1]){
      const g=rows[name][j],actual=match(c,g,name)
      assert.deepEqual(actual.slice(0,2),[g.result,g.ticks])
    }
  }
  for(const q of rows.Pilot)assert.equal(q.code,0)
  for(const r of p.records.filter(x=>x.at===null))assert.equal(r.rows.length,1)
  model.forest[0]=[1,1]
  assert.throws(()=>verifyModel('pilot',model))
})

import {score as browser} from '../dashboard/study-score.js'
test('The late decision includes unresolved games and the viewer preserves layout groups',()=>{
  const spec=dataset('dev','pilot'),p=get('dev')
  const {pairs,base,upper,counts}=analyze(spec,p)
  assert.deepEqual([counts.jobs,counts.active,base,upper],[2136,188,191,233.5])
  assert.deepEqual(pairs.Paired.grid,[[17,3,9],[7,35,30],[6,1,148]])
  assert.ok(pairs.Paired.delta.lo>.029&&pairs.Forest.delta.lo>.03)
  const study=read('dashboard/studies.json').luffdev
  assert.deepEqual(study.players,Object.keys(spec.players))
  const seeds=study.cells.flatMap(r=>Array.from({length:study.n},(_,i)=>r.seed+i*r.step))
  assert.deepEqual(seeds.toSorted((a,b)=>a-b),p.records.filter(r=>!r.seat).map(r=>r.seed))
  for(const id of ['Paired','Forest','Inside']){
    const scored=browser(study,id,'Pilot')
    assert.ok(Math.abs(scored.delta-pairs[id].delta.mean)<1e-10)
    assert.equal(scored.starts,128)
  }
  const {main,choice}=get('pilot-cost')
  assert.equal(main.frames,main.streams.reduce((s,q)=>s+q.n,0))
  assert.equal(choice.n,counts.active)
  for(const id of ['Paired','Forest']){
    const r=choice.recorded[id]
    assert.equal(r.changed,p.records.length-pairs[id].choices[0])
    assert.equal(r.cpu.length,choice.rounds)
    assert.ok(r.medianCPU>0&&r.p99>=r.p95)
  }
})

test('Unfamiliar rivals reverse the recurrent pilot gain on 640 fresh paired layouts',()=>{
  const c=dataset('transfer','pilot'),p=get('transfer')
  const {counts,base,upper,pairs}=analyze(c,p)
  assert.deepEqual([p.records.length,counts.jobs,counts.active,counts.informative,base,upper],
    [1280,8580,730,352,1137,1205])
  assert.equal(counts.ticks,5273725)
  assert.equal(Object.keys(c.bench).length,20)
  assert.deepEqual(pairs.Paired.grid,[[85,3,16],[14,18,46],[44,11,1043]])
  assert.ok(pairs.Paired.delta.hi<0&&pairs.Careful.delta.lo>0)
  const study=read('dashboard/studies.json').lufftransfer
  assert.ok(study.cells.every(cell=>cell.step===160))
  const {rows}=score(c,p)
  for(const k of ['Paired','Careful']){
    const a=browser(study,k,'Pilot'),b=pairs[k]
    assert.equal(a.starts,640)
    for(const [x,y] of [[a.delta,b.delta.mean],[a.lo,b.delta.lo],[a.hi,b.delta.hi]])assert.ok(Math.abs(x-y)<1e-10)
    const game={...c,players:{[k]:deployed(c,k)}}
    for(const seat of [0,1]){
      const r=rows[k].find((q,i)=>q.code&&q.seat===seat&&q.result!==rows.Pilot[i].result)
      assert.ok(r)
      assert.deepEqual(match(game,r,k).slice(0,2),[r.result,r.ticks])
    }
  }
})

import {compare as expanded,panels as followup} from '../season7/luff/large.js'
import {check as validated} from '../season7/polar/bench.js'

test('The larger Luff fit shares recorded paths and reproduces actions in the live actor',()=>{
  const {counts,parity}=verifyModel('train',get('train'))
  assert.deepEqual([counts.records,counts.active,counts.informative,counts.jobs,counts.ticks],
    [12288,8130,4647,93588,63670401])
  assert.equal(parity.probes,90)
  assert.ok(parity.worst<1e-6)
  const {spec,games,counts:cost}=expanded()
  assert.equal(cost.jobs,8580)
  const study=read('dashboard/studies.json').lufftransfer
  assert.deepEqual(study.players,Object.keys(spec.players))
  for(const id of ['LargeCareful','LargeRaw']){
    const q=browser(study,id,'Pilot')
    assert.equal(q.starts,640)
    if(id==='LargeCareful')assert.ok(Math.abs(q.delta-15/1280)<1e-10&&q.lo>0)
    const k=games[id].findIndex((g,i)=>g.code&&g.result!==games.Pilot[i].result)
    assert.ok(k>=0)
    const c={...spec,players:{[id]:deployed(spec,id)}}
    for(const j of [k,k^1]){
      const g=games[id][j]
      assert.deepEqual(match(c,g,id).slice(0,2),[g.result,g.ticks])
    }
  }
  const {choice,main}=get('train-cost')
  assert.equal(choice.n,188)
  assert.equal(main.frames,10089)
})
test('The first fresh Luff check uses a separate control for each pilot',()=>{
  const c=followup.fresh,p=get('fresh'),rows=validated(c,p)
  const key=rows.Quick.findIndex((g,i)=>g.result!==rows.Rapid5[i].result)
  assert.ok(key>=0)
  const q=read('dashboard/studies.json').lufffresh
  assert.equal(q.hash,digest(c))
  assert.equal(p.usage.jobs,768)
  for(const j of [key,key^1])
    assert.deepEqual(match(c,rows.Quick[j],'Quick'),p.records.Quick[j])
  for(const [a,b,n] of [['Quick','Rapid5',3.5],['Careful','Variable',5],['Raw','Variable',6.5]]){
    const r=browser(q,a,b)
    assert.equal(r.starts,64)
    assert.ok(Math.abs(r.delta-n/128)<1e-10)
  }
})
