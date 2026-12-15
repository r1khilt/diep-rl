import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {verify} from '../season7/wild/auk-search.js'
import {resumeState} from '../season7/wild/islands.js'
import {match} from '../season7/polar/bench.js'
import {baseline,targets} from '../season7/auk/games.js'
import {audit} from '../season7/auk/audit.js'

const load=k=>read('season7/auk/'+k+'.json')
test('An unfinished search resumes only from a verified extension of its saved islands',()=>{
  const spec={kind:'auk',get:()=>({start:1,count:2}),auditShard:(stage,i,q)=>{
    assert.equal(q.i,i)
    return {jobs:1,ticks:q.ticks}
  }}
  const a={name:'wild7-auk-main',done:false,shards:{1:{i:1,ticks:10}},usage:{jobs:1,ticks:10}}
  const b={...a,done:true,shards:{...a.shards,2:{i:2,ticks:14}},usage:{jobs:2,ticks:24}}
  assert.equal(resumeState(spec,'main',a,null),a)
  assert.equal(resumeState(spec,'main',a,b),b)
  assert.throws(()=>resumeState(spec,'main',b,null))
  assert.throws(()=>resumeState(spec,'main',a,{...a,shards:{2:{i:2,ticks:10}}}))
  assert.throws(()=>resumeState(spec,'main',a,{...a,usage:{jobs:1,ticks:11}}))
  assert.throws(()=>resumeState(spec,'main',a,{...a,shards:{1:{i:1,ticks:10,different:true}}}))
})
test('Auk registry agrees with the original recorded matchup and audited ledger',()=>{
  assert.deepEqual(audit(),load('audit'))
  const p=load('fixed'),actor={...baseline,auk:load('local')}
  for(const seat of [0,1]){
    const [result,ticks,a,b,changes]=p.rows.Auk[seat]
    assert.ok(changes>0)
    const task={condition:'center',seat,seed:p.config.seed,enemy:'Hunter'}
    assert.deepEqual(match({players:{Auk:actor},bench:targets,limit:1500},task,'Auk'),
      [result,ticks,+(a>0&&b>0),a,b])
  }
})

test('Independent search verifies ranks, participants, seeds and counters',()=>{
  const p=load('island')
  assert.deepEqual(verify('smoke',p),{jobs:64,ticks:18971})
  assert.throws(()=>verify('main',p))
  for(const change of [
    q=>q.name='wild7-sextile-smoke',q=>q.done=false,q=>q.usage.ticks++,
    q=>q.shards[1].seed++,q=>q.shards[1].rounds[0].ranking.reverse(),
    q=>q.shards[1].rounds[0].data.config.enemies.reverse()
  ]){
    const q=structuredClone(p)
    change(q)
    assert.throws(()=>verify('smoke',q))
  }
})

test('Two-volley activation replays both tested seats in the standard registry',()=>{
  const p=load('volley-fixed'),Auk={...baseline,auk:{...load('local'),volley:true}}
  for(const seat of [0,1]){
    const i=p.rows.Auk.findIndex((r,k)=>k%2===seat&&r[4]>0)
    assert.ok(i>=0&&i<2*p.config.n)
    const [result,ticks,a,b]=p.rows.Auk[i]
    const task={condition:'center',seat,seed:p.config.seed+Math.floor(i/2),enemy:'Hunter'}
    assert.deepEqual(match({players:{Auk},bench:targets,limit:1500},task,'Auk'),
      [result,ticks,+(a>0&&b>0),a,b])
  }
  const stages=['volley-screen','volley-fixed','volley-other','volley-hard']
  assert.deepEqual(['jobs','ticks'].map(k=>stages.reduce((s,id)=>s+load(id).usage[k],0)),
    [5576,1631951])
})

import {appendFinished,auditShard} from '../season7/wild/auk-search.js'
test('All fourteen Auk searches regenerate exactly after JSON serialization',()=>{
  const p=load('islands')
  assert.deepEqual(verify('main',p),{jobs:98560,ticks:37310372})
  assert.equal(Object.keys(p.shards).length,14)
  const q=p.shards[9],cost=auditShard('main',9,q)
  assert.equal(cost.jobs,7040)
  const original={...p,shards:{...p.shards},done:false,usage:{jobs:p.usage.jobs-cost.jobs,ticks:p.usage.ticks-cost.ticks}}
  delete original.shards[9]
  const updated=appendFinished('main',original,9,q)
  assert.ok(updated.done&&updated.usage.recoveredWorkerMs>0)
  assert.deepEqual(verify('main',updated),verify('main',p))
  assert.ok(!Object.hasOwn(original.shards,9))
  assert.throws(()=>appendFinished('main',updated,9,q))
  assert.throws(()=>appendFinished('main',original,9,{...q,rounds:q.rounds.slice(0,10)}))
  const broken=structuredClone(q)
  broken.rounds[4].data.players.A0.drive=.00001
  assert.throws(()=>appendFinished('main',original,9,broken))
})
