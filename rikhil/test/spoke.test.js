import {readStudies} from '../season7/catalog.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {digest} from '../season7/matched.js'
import {createSpoke,detect} from '../season7/spoke/index.js'
import {choose,design,load,guarded,selective} from '../season7/spoke/run.js'
import {game} from '../season7/spoke/game.js'
import {studies,report,paired} from '../season7/spoke/report.js'
import {compare} from '../season7/spoke/compare.js'
import {read} from '../season6/common.js'
import {score} from '../dashboard/study-score.js'

test('Spoke browser cells retain the real rotating starts and both seats',()=>{
  for(const stage of ['radial','rapid']){
    const {spec,base,games,step}=compare(stage)
    const study=readStudies()['spoke'+stage]
    const result=score(study,'Spoke',base)
    assert.equal(step,224)
    assert.ok(study.cells.every(c=>c.step===step))
    const starts=study.cells.flatMap(c=>Array.from({length:spec.n},(_,i)=>c.seed+i*c.step))
    assert.deepEqual(starts,games[base].filter(g=>g.seat===0).map(g=>g.seed))
    assert.equal(starts.length,stage==='radial'?784:588)
    assert.ok(Math.abs(result.delta-(stage==='radial'?32/1568:0))<1e-10)
  }
})

const ball=(radius,x,y=0)=>({x:400+x,y,color:15,radius,sides:1})
const frame=(tick,...row)=>({alive:true,tick,healthFraction:1,gridX:0,gridY:0,entities:[ball(34,0),...row]})
const wave=[ball(14,65),ball(14,0,65)]
test('Spoke requires two rapid quarter-turn volleys or two distinct launch sizes',()=>{
  const radial=detect(),stream=detect(),slow=detect()
  assert.equal(radial(frame(2,...wave)),0)
  assert.equal(radial(frame(3,...wave)),0)
  assert.equal(radial(frame(7,...wave)),1)
  for(let i=0;i<100;i+=8)assert.equal(slow(frame(i,...wave)),0)
  assert.equal(stream(frame(2,ball(9,50))),0)
  assert.equal(stream(frame(18,ball(10,39))),0)
  assert.equal(stream(frame(20,ball(9,47))),2)
})
test('Spoke caches duplicate frames, preserves aim and waits before radial pursuit',()=>{
  let calls=0
  const raw={fire:true,aimX:.7,aimY:-.31,dx:-1,dy:0}
  const act=createSpoke(load('local'),3000,()=>{calls++;return raw})
  assert.equal(act(frame(0,...wave)),raw)
  assert.equal(act(frame(5,...wave)),raw)
  const f=frame(210,...wave)
  const action=act(f)
  assert.equal(action,act(f))
  assert.equal(calls,3)
  assert.equal(action.aimX,raw.aimX)
  assert.equal(action.aimY,raw.aimY)
  assert.equal(action.dx,1)
})
test('Spoke schedule and recorded results match disjoint layouts and frozen controllers',()=>{
  const seen=new Set(),summary=load('report')
  const [pilot,,haven]=design('fresh').players
  assert.equal(summary.pilot,digest(pilot))
  assert.equal(summary.haven,digest(haven))
  assert.deepEqual(choose(load('fit')),load('local'))
  assert.deepEqual(guarded(load('local')),load('guarded'))
  const total={duels:0,ticks:0}
  for(const key of studies){
    const doc=load(key),r=report(key,doc)
    assert.deepEqual(r,summary.records[key])
    for(const [q] of doc.rows)if(!q.seat){
      assert.ok(!seen.has(q.seed)&&q.seed>=1960000000&&q.seed<1970000000)
      seen.add(q.seed)
    }
    total.duels+=r.duels
    total.ticks+=r.ticks
  }
  assert.deepEqual(summary.total,total)
  const train=Object.values(design('fit').bench).map(digest)
  for(const key of ['opening','novel'])for(const rival of Object.values(design(key).bench))
    assert.ok(!train.includes(digest(rival)))
})
test('Spoke pairs seats within each sampled layout',()=>{
  const rows=[0,1,2,3].map(j=>[{enemy:'A',mode:'open',seed:1960000000+(j>>1),seat:j%2},
    [[0,10,0],[j%2?1:-1,30,1]]])
  assert.deepEqual(paired(rows).interval,[0,0])
  rows[1][0].seed++
  assert.throws(()=>paired(rows))
})
test('Spoke replays both seats of a changed fresh start',()=>{
  const {rows}=load('fresh'),{players,bench}=design('fresh')
  const i=rows.findIndex(([,g])=>g[0][0]!==g[1][0])
  assert.ok(i>=0)
  for(const [task,games] of rows.slice(i-i%2,i-i%2+2)){
    assert.deepEqual(players.map(w=>game(w,bench[task.enemy],task)),games)
  }
})
test('Guarded Spoke rejects satellite projectiles and waits for three radial volleys',()=>{
  for(const r of [8,18,24]){
    const gate=detect(true)
    assert.equal(gate(frame(2,ball(r,100))),0)
    assert.equal(gate(frame(4,ball(9,50),ball(10,39))),0)
  }
  const gate=detect(true)
  assert.equal(gate(frame(2,...wave)),0)
  assert.equal(gate(frame(7,...wave)),0)
  assert.equal(gate(frame(12,...wave)),1)
})
test('Guarded Spoke keeps a regular stream unchanged before tick 350',()=>{
  const raw={fire:true,aimX:.5,aimY:-.22,dx:-1,dy:0}
  const play=createSpoke(load('guarded'),3000,()=>raw)
  for(let t=0;t<350;t++)assert.equal(play(frame(t,ball(9,55),ball(10,40))),raw)
  const a=play(frame(350,ball(9,55)))
  assert.notEqual(a,raw)
  assert.equal(a.aimX,raw.aimX)
  assert.equal(a.aimY,raw.aimY)
})
test('Guarded Spoke replays a changed pair on the new cohort',()=>{
  const {rows}=load('retest'),{players,bench}=design('retest')
  const i=rows.findIndex(([,g])=>g[0][0]!==g[1][0])
  assert.ok(i>=0)
  for(const [task,games] of rows.slice(i-i%2,i-i%2+2)){
    assert.deepEqual(players.map(w=>game(w,bench[task.enemy],task)),games)
  }
})
test('Spoke candidate comes from lane selection and has distinct new mutations',()=>{
  const study=load('lane')
  const scores=study.arms.map((_,i)=>study.rows.reduce((s,r)=>s+r[1][i][0],0))
  const best=scores.indexOf(Math.max(...scores.slice(1)),1)
  assert.deepEqual(load('candidate'),study.arms[best])
  const past=['fit','novel','retest'].flatMap(k=>Object.values(design(k).bench).map(digest))
  const current=design('confirm').bench
  for(const [key,w] of Object.entries(current))if(/\d$/.test(key))assert.ok(!past.includes(digest(w)))
  for(const key of ['rare','transfer']){
    for(const w of Object.values(design(key).bench))assert.ok(![5,39].includes(w.build.tank))
  }
})
test('Spoke candidate replays a changed pair under each signature',()=>{
  const {rows}=load('confirm'),{players,bench}=design('confirm')
  for(const name of ['Octo','Auto']){
    const i=rows.findIndex(([q,g])=>q.enemy.startsWith(name)&&g[0][0]!==g[1][0])
    assert.ok(i>=0)
    for(const [task,games] of rows.slice(i-i%2,i-i%2+2)){
      assert.deepEqual(players.map(w=>game(w,bench[task.enemy],task)),games)
    }
  }
})
test('Selective Spoke defers fast streams and preserves the untouched control cohort',()=>{
  const weights=load('selective')
  assert.deepEqual(weights,selective(load('candidate')))
  const cmd={fire:true,dx:-1,dy:0,aimX:1,aimY:0}
  const fast=createSpoke(weights,3000,()=>cmd)
  const slow=createSpoke(weights,3000,()=>cmd)
  for(let t=0;t<=35;t++){
    const f=frame(t,ball(9,55),ball(10,39))
    slow(f)
    for(const o of f.entities)o.x+=t*8
    assert.equal(fast(f),cmd)
  }
  assert.ok(slow.usage()>0)
  assert.equal(fast.usage(),0)
  for(const stage of ['rare','transfer']){
    const {rows}=load(stage)
    for(const [,games] of rows)assert.deepEqual(games[1],games[0])
  }
})
test('Selective Spoke evaluates independent starts and mutations reproducibly',()=>{
  const {rows}=load('speed'),{players,bench}=design('speed')
  const past=['fit','novel','retest','confirm'].flatMap(k=>Object.values(design(k).bench).map(digest))
  for(const [key,w] of Object.entries(bench))if(/\d$/.test(key))assert.ok(!past.includes(digest(w)))
  for(const prefix of ['Octo','Auto']){
    const i=rows.findIndex(([task,g])=>task.enemy.startsWith(prefix)&&g[0][0]!==g[1][0])
    assert.ok(i>=0)
    for(const [task,games] of rows.slice(i-i%2,i-i%2+2)){
      assert.deepEqual(players.map(w=>game(w,bench[task.enemy],task)),games)
    }
  }
})
test('The radial-only pilot cannot change the stream or the first 700 ticks',()=>{
  const p=load('radial-only')
  assert.deepEqual(p,{strict:true,radial:load('selective').radial})
  const raw={fire:true,aimX:.55,aimY:0,dx:-1,dy:0}
  const radial=createSpoke(p,3000,()=>raw)
  const stream=createSpoke(p,3000,()=>raw)
  for(const tick of [0,5,10,15,695,699,700,750]){
    assert.equal(stream(frame(tick,ball(9,55),ball(10,39))),raw)
    const a=radial(frame(tick,...wave))
    if(tick<700)assert.equal(a,raw)
    else assert.equal(a.dx,1)
  }
  const {rows}=load('radial'),{players,bench}=design('radial')
  const past=['fit','novel','retest','confirm','speed'].flatMap(k=>Object.values(design(k).bench).map(digest))
  for(const [key,w] of Object.entries(bench))if(/\d$/.test(key))assert.ok(!past.includes(digest(w)))
  const i=rows.findIndex(([task,g])=>g[0][0]!==g[1][0])
  assert.ok(i>=0)
  for(const [task,games] of rows.slice(i-i%2,i-i%2+2)){
    assert.deepEqual(players.map(w=>game(w,bench[task.enemy],task)),games)
  }
})
test('Spoke uses the released Rapid 5 weights and an independent mutation panel',()=>{
  const {players,bench}=design('rapid'),{rows}=load('rapid')
  assert.equal(digest(players[0]),load('report').rapid)
  assert.equal(players[0].build.stats[4],5)
  assert.deepEqual(players[1].spoke,load('radial-only'))
  const previous=Object.values(design('radial').bench).map(digest)
  for(const [key,w] of Object.entries(bench))if(/\d$/.test(key))assert.ok(!previous.includes(digest(w)))
  const i=rows.findIndex(([task,g])=>g[1][2]>0)
  assert.ok(i>=0)
  for(const [task,games] of rows.slice(i-i%2,i-i%2+2)){
    assert.deepEqual(players.map(w=>game(w,bench[task.enemy],task)),games)
  }
})
test('Pre-intervention camera summaries cover exactly the triggered games',async()=>{
  const {summarize,lens}=await import('../season7/spoke/motion.js')
  const result=load('motion')
  for(const key of ['rapid','radial']){
    const p=result[key]
    assert.equal(p.prefixes,p.rows.length)
    assert.equal(p.ticks,p.prefixes*700)
    assert.deepEqual(summarize(key,p.rows),p.bins)
  }
  const {take,result:read}=lens()
  for(let i=0;i<=699;i++)take(frame(i))
  const fixed=read()
  take({...frame(700),healthFraction:.1})
  assert.deepEqual(read(),fixed)
})
