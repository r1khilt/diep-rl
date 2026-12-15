import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {createAgent} from '../season4/agents.js'
import {digest} from '../season7/matched.js'
import {Lumen} from '../season7/lumen/recipe.js'
import {streams} from '../season7/polar/cost.js'
import {plan as plans} from '../season7/polar/bench.js'
import {game} from '../season7/lagoon/game.js'
import {createAim,menu} from '../season7/lyra/aim.js'
import {compile,player} from '../season7/lyra/network.js'
import {split,verify} from '../season7/lyra/fit.js'
import {collect,sets} from '../season7/lyra/rollout.js'
import {audit} from '../season7/lyra/archive.js'
import {controller,body,columns} from '../season7/lyra/decision.js'
import {plan,model,path,specs} from '../season7/lyra/scout.js'
import {comparison} from '../season7/lyra/comparison.js'
import {panels} from '../season7/lyra/recipe.js'
import {equip} from '../season7/lyra/index.js'

test('Each recorded option branches from a byte-identical camera history and ends at a legal outcome',()=>{
  const q=audit('warm'),tasks=plan(sets.warm)
  assert.equal(q.usage.games,4780)
  assert.equal(q.usage.variable,110)
  assert.equal(q.usage.choices,955)
  for(const i of [q.rows.findIndex(r=>r.step<0),q.rows.findIndex(r=>r.step>0&&new Set(r.results.map(v=>v[0])).size>1)]){
    assert.ok(i>=0)
    assert.deepEqual(collect(tasks[i],sets.warm.bench[tasks[i].enemy]),q.rows[i])
  }
  const changed=structuredClone(q)
  changed.rows[0].results[0][0]*=-1
  changed.rows[0].results[0][1]++
  assert.throws(()=>audit('warm',changed))
})
test('Six objectives and architectures transfer to JS and padded objects contribute zero',()=>{
  const {checks,worst,models}=verify('warm')
  assert.equal(checks,900)
  assert.ok(worst<1e-6)
  const q=audit('warm').rows.find(r=>r.step>=0)
  const x=split(q.encoded),y=x.map(row=>row.slice())
  assert.ok(x.length>0)
  for(const r of y)for(let k=body;k<columns;k+=10)if(!r[k])r[k+4]=60
  for(const [id,m] of Object.entries(models)){
    const f=compile(id,m.nets[0])
    assert.deepEqual(f(x),f(y))
    assert.throws(()=>f([]))
    assert.throws(()=>compile(id,{...m.nets[0],bad:[]}))
    assert.ok(Number.isInteger(player(m)(x,0,42,0)))
  }
  assert.throws(()=>player({...models.actor,margin:-.1}))
  assert.throws(()=>createAgent(equip(Lumen,model,{fixed:5}),3000))
  assert.throws(()=>createAgent(equip(Lumen,model,{...models.flat,bad:1}),3000))
})
test('A repeated frame cannot change an option. Fixed delivery never triggers a switch',()=>{
  const bench=specs.full.bench
  const events=streams(['Hunter'],1792372000,bench,Lumen,['center','near','burst','jitter','lag7'])
  let branches=0
  for(const {mode,frames,side} of events){
    const prior=createAgent(Lumen,side)
    const times=[]
    const act=controller(createAgent(Lumen,side),side,model,(rows,i,t)=>{
      assert.equal(i,times.length)
      if(i)assert.ok(t-times.at(-1)>=64)
      times.push(t)
      return 3
    })
    for(const f of frames){
      const a=act(f),b=prior(f),state=act.stats()
      assert.deepEqual(act(f),a)
      assert.deepEqual(act.stats(),state)
      if(!['burst','jitter'].includes(mode))assert.deepEqual(a,b)
    }
    if(!['burst','jitter'].includes(mode))assert.equal(times.length,0)
    branches+=times.length
  }
  assert.ok(branches>0)
})
test('The fixed screens replay after sharing the forecast service and all game seeds are disjoint',()=>{
  const seen=new Set()
  for(const k of ['gaps','full']){
    const q=read(path(k)),c=specs[k]
    const {usage}=comparison(k)
    assert.equal(usage.jobs,144*c.arms.length)
    const i=c.arms.indexOf(k==='full'?'Net':'Tree')
    for(const {task,scores} of q.rows.slice(2,4)){
      const v=game(Lumen,c.bench[task.enemy],task,(base,side)=>createAim(base,side,menu[c.arms[i]],model))
      assert.deepEqual(v,scores[i])
    }
    assert.throws(()=>comparison(k,{...q,hash:digest(0)}))
  }
  for(const jobs of [...Object.values(specs).map(plan),plan(sets.warm),plan(sets.wide),...Object.values(panels).map(plans)])
    for(const q of jobs)if(q.seat===0){
      assert.ok(!seen.has(q.seed)&&q.seed>=1792300000&&q.seed<1792400000)
      seen.add(q.seed)
    }
})

test('Expanded Lyra collection, objectives and larger exports have independent count checks',()=>{
  const q=audit('wide')
  assert.deepEqual(q.usage,{games:17972,ticks:7047393,choices:3593,variable:370})
  const {worst,checks,models}=verify('wide')
  assert.ok(worst<1e-6)
  assert.equal(checks,900)
  const sample=split(q.rows.find(r=>r.step>=0).encoded)
  for(const m of Object.values(models)){
    const score=compile(m.kind,m.nets[0])(sample)
    assert.equal(score.length,5)
    assert.ok(score.every(Number.isFinite))
    if(m.kind==='distribution')assert.ok(score.every(x=>x>=0&&x<=1))
    else assert.ok(Math.abs(score.reduce((a,b)=>a+b,0))<1e-9)
  }
  const d=read('season7/lyra/wide-fit.json')
  assert.equal(d.sources.reduce((n,x)=>n+x.n,0),4548)
  d.sources[0].sha=d.sources[1].sha
  assert.throws(()=>verify('wide',d))
})

import {names as liveIds,playable as live} from '../season7/lyra/playable.js'
test('Runtime Lyra reconstructs every studied rule without opening training records',()=>{
  const fetch=k=>{
    assert.match(k,/^(models\/vortex|season7\/(monsoon\/fit|swash\/fit|kepler\/mixed|lyra\/wide-fit))\.json$/)
    return read(k)
  }
  for(const k of liveIds){
    const id=k.slice(4)||'Lyra'
    const ref=panels.matched.players[id]??panels.correction.players[id]
    assert.equal(digest(live(k,fetch)),digest(ref))
  }
  assert.throws(()=>live('LyraMissing',fetch))
})
