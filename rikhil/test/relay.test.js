import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {digest} from '../season7/matched.js'
import {match} from '../season7/polar/bench.js'
import {verify,schedule,hydrate} from '../season7/tandem/collect.js'
import {config,stages} from '../season7/relay/recipe.js'
import {group,play} from '../season7/relay/game.js'
import {decision,frame,offers} from '../season7/relay/index.js'
import {Rapid5,Rapid7} from '../season7/sundial/speed.js'
import {index} from '../season7/relay/evaluate.js'
import {compare,variants} from '../season7/relay/contrast.js'
import {audit,load,path} from '../season7/relay/archive.js'

test('Relay separates seeds and seats and does not change the equipped pilot',()=>{
  const used=new Set(),training=new Set()
  for(const [stage,s] of Object.entries(stages)){
    const c=config(stage)
    assert.deepEqual({...c.pilot,...c.router},s.level===5?Rapid5:Rapid7)
    if(['train','fast','pilot'].includes(stage))
      for(const actor of Object.values(c.bench))training.add(digest(actor))
    let n=0
    const {pilot,router,bench,...data}=c
    assert.deepEqual(hydrate({...data,hash:digest(c)},{pilot,router,bench}),c)
    assert.throws(()=>hydrate({...data,hash:digest(c),seed:1},{pilot,router,bench}))
    for(let i=0;i<s.parts;i++){
      const tasks=schedule(config(stage,i))
      for(const [j,t] of tasks.entries()){
        n++
        assert.equal(t.seat,j%2)
        if(!t.seat){
          assert.ok(!used.has(t.seed))
          used.add(t.seed)
          assert.deepEqual(tasks[j+1],{...t,seat:1})
        }
      }
    }
    assert.equal(n,c.n*Object.keys(bench).length*c.conditions.length*2)
  }
  for(const stage of ['dev','risk','familiar','transfer','shift'])
    for(const w of Object.values(config(stage).bench))assert.ok(!training.has(digest(w)))
})
test('Relay offers encode the proposed action and isolate the frozen predictor input',()=>{
  const x=new Int8Array(56)
  x[29]=60
  x[40]=60
  const y=frame(x,1260,4)
  assert.equal(y[29],0)
  assert.equal(y[33],60)
  assert.equal(y[4],105)
  assert.equal(x[29],60)
  assert.equal(x[33],0)
  assert.equal(y[40],60)
  assert.throws(()=>frame(x,102,0))
  assert.throws(()=>decision({fixed:-1}))
  assert.throws(()=>decision({nets:[]}))
  const wait=decision({fixed:300})
  assert.equal(wait(y,299),false)
  assert.equal(wait(y,300),true)
})
test('Every measured handoff shares the exact public prefix, reconstructed through the registry',()=>{
  const c=config('smoke'),p=read('season7/relay/smoke.json')
  const stats=verify(c,p)
  const tasks=schedule(c)
  assert.equal(stats.jobs,p.records.length+stats.frames)
  assert.ok(stats.informative>0)
  for(const seat of [0,1]){
    const i=p.records.findIndex(r=>r.seat===seat&&r.history.length>=2)
    assert.ok(i>=0)
    const t=tasks[i],r=p.records[i]
    assert.deepEqual(group(c,t,'stock'),r)
    assert.ok(r.history.length<=offers)
    const cfg=fixed=>({...c.pilot,relay:{...c.router,fixed}})
    const players={Pilot:c.pilot,Rapid:Rapid5,Now:cfg(0),Never:cfg(1500),Next:cfg(r.history[1][0])}
    const values={}
    for(const [k,w] of Object.entries(players)){
      const j=index(w,r)
      const a=values[k]=match({...c,players},t,k)
      assert.deepEqual(a.slice(0,2),r.rows[j].slice(0,2))
      if(k==='Next'){
        assert.equal(j,2)
        assert.deepEqual(a.slice(3),play(c,t,1).hp)
      }
    }
    assert.deepEqual(values.Never,values.Pilot)
    assert.deepEqual(values.Now,values.Rapid)
  }
})
test('Missing outcomes, a repeated offer and a forged clock invalidate the collection',()=>{
  const c=config('smoke'),p=read('season7/relay/smoke.json')
  for(const change of [r=>r.rows.pop(),r=>r.history[1]=r.history[0],
    r=>r.history[0][0]+=18,r=>r.history[0][1]='']) {
    const q=structuredClone(p)
    change(q.records.find(r=>r.history.length>1))
    assert.throws(()=>verify(c,q))
  }
})

test('Matched neural fits retain the decision, warmup and collection contracts',()=>{
  const m=read(path('pilot'))
  for(const v of variants){
    const {counts,check}=load('pilot',v)
    assert.deepEqual(read(path('pilot',v)).manifest,m.manifest)
    assert.deepEqual([counts.jobs,counts.ticks,counts.frames,counts.informative],[971,691758,715,81])
    assert.ok(check.probes===378&&check.worst<.000001)
  }
  const q=structuredClone(m)
  q.fits.direct[0].history[0].loss+=.001
  assert.throws(()=>audit('pilot',q))
  const t=read('season7/relay/cost.json')
  assert.equal(t.frames,t.streams.reduce((s,g)=>s+g.n,0))
  assert.equal(t.streams.length,16)
  for(const r of Object.values(t.results))assert.equal(r.medianCPU,r.cpu.toSorted((a,b)=>a-b)[2])
})
test('The risky rematch exposes equal scores with different loss rates and deferred choices',()=>{
  const {spec,games,usage,rows}=compare('risk')
  assert.deepEqual(usage,{jobs:1114,ticks:845880})
  const score=k=>games[k].reduce((s,r)=>s+(r.result+1)/2,0)
  assert.deepEqual(['Pilot','Rapid','Direct'].map(score),[224.5,224.5,224.5])
  assert.deepEqual(['Pilot','Rapid','Direct'].map(k=>games[k].filter(r=>r.result<0).length),[2,29,30])
  assert.equal(rows.reduce((n,{r})=>n+Math.max(...r.rows.map(row=>(1+row[0])/2)),0),254.5)
  for(const seat of [0,1]){
    const g=games.Direct.find((g,i)=>g.seat===seat&&g.pick>1&&g.ticks!==games.Rapid[i].ticks)
    assert.ok(g)
    assert.deepEqual(match(spec,g,'Direct').slice(0,2),[g.result,g.ticks])
  }
})
test('A deployed Relay controller replays the selected continuation in either seat',()=>{
  const {games,spec,usage,step,rows}=compare()
  assert.deepEqual(usage,{jobs:935,ticks:649721})
  assert.equal(Object.keys(games).length,15)
  assert.equal(step,32)
  assert.equal(games.Direct.filter(r=>r.result===1).length,248)
  assert.equal(games.Rapid.filter(r=>r.result===1).length,252)
  const best=rows.reduce((n,{r})=>n+Math.max(...r.rows.map(row=>(1+row[0])/2)),0)
  assert.equal(best,253.5)
  for(const seat of [0,1]){
    for(const id of ['Direct','Fitted','ScalarDirect']){
      const i=games[id].findIndex((g,j)=>g.seat===seat&&g.pick>1&&g.ticks!==games.Rapid[j].ticks)
      assert.ok(i>=0)
      const g=games[id][i]
      assert.deepEqual(match(spec,g,id).slice(0,2),[g.result,g.ticks])
    }
  }
})
