import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {digest} from '../season7/matched.js'
import {createSchool} from '../season7/school/index.js'
import {stages,train,schedule,Kitehawk} from '../season7/school/run.js'
import {policy} from '../season7/school/fit.js'
import {design,altered} from '../season7/school/evaluate.js'
import {summarize,unpack,paired} from '../season7/school/report.js'
import {game} from '../season7/school/game.js'
const get=key=>read('season7/school/'+key+'.json')

test('School pursuit weights bind the screened arm and retain Kitehawk movement',()=>{
  const model=get('pursuit')
  assert.deepEqual(model,stages.aim[3][4])
  assert.deepEqual(model.build,Kitehawk.build)
  assert.deepEqual(model.school.pilot,Kitehawk.kitehawk)
  assert.throws(()=>createSchool({...model,build:train.Windrose.build},3000))
  const act=createSchool(model,3000)
  assert.deepEqual(act({alive:false}),{})
  const f={alive:true,tick:0,gridX:0,gridY:0,entities:[]}
  const command=act(f)
  assert.equal(command,act(f))
})
test('School uses separate starts, levels and frozen participants',()=>{
  const hash=new Set([...Object.values(train),...Object.values(altered)].map(digest))
  assert.equal(hash.size,10)
  const seen=new Set()
  function add(tasks){
    for(let i=0;i<tasks.length;i+=2){
      const a=tasks[i],b=tasks[i+1]
      assert.equal(a.seat,0)
      assert.deepEqual({...a,seat:1},b)
      assert.ok(!seen.has(a.seed)&&a.seed>=1911000000&&a.seed<1918000000)
      seen.add(a.seed)
    }
  }
  for(const k of ['gear','aim','orbit','fresh','altered','ablate'])add(design(k).tasks)
  for(let i=0;i<10;i++)add(schedule(1911310000+1000*i,1,train))
  add(schedule(1912000000,7,train))
  const report=get('report')
  const choices=[Kitehawk,get('pursuit'),policy(report.fit.means[4]),policy(report.fit.means[9])]
  assert.deepEqual(choices.map(digest),report.select.arms)
  const scores=report.select.points
  assert.deepEqual(get('local'),choices[scores.indexOf(Math.max(...scores.slice(1)),1)])
})
test('School bootstrap keeps both seats of a layout together',()=>{
  const rows=[0,1,2,3].map(j=>[{enemy:'A',mode:'open',seed:1911000000+(j>>1),seat:j%2},
    [[0,10],[j%2?1:-1,30]]])
  assert.deepEqual(paired(rows).ci95,[0,0])
  rows[1][0].seed++
  assert.throws(()=>paired(rows))
})
test('School ledger, validation scores and intervals reconstruct from packed rows',()=>{
  const evidence=get('evidence'),report=get('report')
  for(const stage of ['fresh','altered','ablate']){
    const data=unpack(stage,evidence[stage])
    assert.deepEqual(summarize(stage,data),report[stage])
  }
  for(const metric of ['ticks','trials']){
    const total=Object.entries(report).reduce((a,[k,v])=>a+(k==='total'?0:v[metric]),0)
    assert.equal(total,report.total[metric])
  }
})
test('School reproduces both seats of a changed fresh layout',()=>{
  const {rows,arms}=unpack('fresh',get('evidence').fresh)
  const i=rows.findIndex(([,g])=>g[0][0]!==g[1][0])
  assert.ok(i>=0)
  for(const [task,games] of rows.slice(i-i%2,i-i%2+2)){
    assert.deepEqual(arms.map(p=>game(p,train[task.enemy],task)),games)
  }
})

import {score as viewer} from '../dashboard/study-score.js'
import {compare} from '../season7/school/compare.js'
import {match} from '../season7/polar/bench.js'
import {merge} from '../season7/school/rematch.js'
test('The School field uses the same 48-class schedule for the fitted and two reference players',()=>{
  const {spec,games,packet}=merge('breadth')
  assert.equal(new Set(Object.values(spec.bench).map(w=>w.build.tank)).size,48)
  assert.deepEqual(packet.usage,{jobs:48384,ticks:13716490})
  const study=read('dashboard/studies.json').schoolbreadth
  const gain=viewer(study,'School','Kitehawk')
  assert.equal(gain.starts,8064)
  assert.deepEqual(gain.after,[2035,136,13957])
  assert.ok(gain.lo>.026&&gain.hi<.037)
  assert.ok(viewer(study,'School','Pursuit').lo>0)
  const pts=(k,e)=>games[k].filter(r=>r.enemy===e).reduce((n,r)=>n+(1+r.result)/2,0)
  const diff=Object.keys(spec.bench).map(k=>Math.sign(pts('School',k)-pts('Kitehawk',k)))
  assert.deepEqual([1,0,-1].map(v=>diff.filter(d=>d===v).length),[36,4,8])
  assert.equal(pts('School','Ranger'),103)
  assert.equal(pts('School','SpreadShot'),155.5)
})
test('The School fit transfers to 14 separate Spread Shot pilots with both seats paired',()=>{
  const {spec,games,packet}=merge('players')
  const old=new Set(Object.values(train).map(digest))
  assert.equal(Object.keys(spec.bench).length,14)
  for(const p of Object.values(spec.bench)){
    assert.equal(p.build.tank,42)
    assert.ok(!old.has(digest(p)))
  }
  assert.deepEqual(packet.usage,{jobs:32928,ticks:6661588})
  const study=read('dashboard/studies.json').schoolplayers
  const diff=viewer(study,'School','Kitehawk')
  assert.equal(diff.starts,5488)
  assert.deepEqual(diff.grid,[[4815,28,2348],[8,0,15],[896,11,2855]])
  assert.ok(viewer(study,'School','Pursuit').lo>.02)
  for(const seat of [0,1]){
    const i=games.School.findIndex((g,i)=>g.seat===seat&&g.result!==games.Pursuit[i].result)
    assert.ok(i>=0)
    assert.deepEqual(match(spec,games.School[i],'School'),packet.records.School[i])
  }
  assert.throws(()=>merge('players',undefined,get('trained')))
})
test('School replication joins only identical schedules, with the original outcomes and seats',()=>{
  const {spec,games,packet}=merge('rematch')
  assert.deepEqual(packet.usage,{jobs:13440,ticks:3456810})
  const study=read('dashboard/studies.json').schoolrematch
  const diff=viewer(study,'School','Kitehawk')
  assert.equal(diff.starts,2240)
  assert.deepEqual(diff.grid,[[2512,3,755],[2,0,4],[355,2,847]])
  assert.ok(diff.lo>.075&&diff.hi<.105)
  assert.ok(viewer(study,'School','Pursuit').lo<0)
  for(const seat of [0,1]){
    const i=games.School.findIndex((g,i)=>g.seat===seat&&g.result>games.Kitehawk[i].result)
    assert.ok(i>=0)
    assert.deepEqual(match(spec,games.School[i],'School'),packet.records.School[i])
  }
  const forged=get('trained')
  forged.hash=get('rematch').hash
  assert.throws(()=>merge('rematch',undefined,forged))
})
test('The Factory roster plays through the public registry on the original paired layouts',()=>{
  const report=get('report'),studies=read('dashboard/studies.json')
  for(const stage of ['fresh','altered','ablate']){
    const {spec,games}=compare(stage),s=studies['school'+stage]
    const scores=viewer(s,'School',s.base),ref=report[stage].paired
    assert.ok(Math.abs(scores.delta-ref.delta)<.000006)
    assert.deepEqual(scores.after,ref.wdl[1].toReversed())
    assert.equal(scores.starts*2,ref.n)
    assert.ok(s.cells.every(c=>c.step===96))
    const seeds=s.cells.flatMap(c=>Array.from({length:s.n},(_,i)=>c.seed+i*c.step))
    assert.deepEqual(seeds,games.School.filter(r=>!r.seat).map(r=>r.seed))
    for(const q of games.School.slice(0,2))
      assert.deepEqual(match(spec,q,'School').slice(0,2),[q.result,q.ticks])
  }
})
