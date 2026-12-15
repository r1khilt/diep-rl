import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {createAgent} from '../season4/agents.js'
import {digest} from '../season7/matched.js'
import {z} from '../season7/builds.js'
import {estimate,gauge} from '../season7/knot/gauge.js'
import {travel,command,createKnot} from '../season7/knot/index.js'
import {tests,schedule as shots,play,score,verify as inspect} from '../season7/knot/probe.js'
import {load,config,validate,gear,equip} from '../season7/knot/data.js'
import {schedule,verify,expandKnot} from '../season7/gust/shard.js'
import {collect} from '../season7/gust/game.js'
import {setup,actor,path} from '../season7/knot/study.js'
import {verify as examine,plan} from '../season7/gust/evaluate.js'
import {match} from '../season7/polar/bench.js'

const data=id=>read('season7/knot/'+id+'.json')
test('The carry correction inverts the same drag approximation at every equipped speed',()=>{
  for(let s=0;s<8;s++)for(let t=1;t<=32;t++){
    const v=20+3*s,d=z*(v*t+(295+.9*v)*(1-.9**t))
    assert.ok(Math.abs(estimate(d,t)-s)<1e-8)
    assert.ok(Math.abs(travel(d+53,s)-t)<.002)
    assert.ok(estimate(d,t,0)>s)
  }
})

test('The gauge requires visible fan evidence and ignores repeated deliveries',()=>{
  const f={alive:true,tick:20,gridX:0,gridY:0,
    entities:[{color:15,sides:1,radius:34,x:300,y:0},{color:15,sides:1,radius:14,x:238,y:0}]}
  const observe=gauge(),q=observe(f)
  assert.ok(!q.confirmed&&q.level===undefined)
  assert.equal(q,observe({...f,entities:[]}))
  assert.equal(q,observe({...f,tick:19}))
  const action={fire:true,dx:1,dy:0,aimX:.5,aimY:0}
  assert.equal(command(4,{age:0,d:200},null,action,null,4,.32),action)
  const base=()=>action
  assert.equal(createKnot({constant:8},3000,base,equip(5).build.stats)(f),action)
  assert.throws(()=>createKnot({stride:4},3000,base,equip(5).build.stats))
  assert.throws(()=>createAgent({build:{tank:1},knot:{constant:0}},3000))
})

test('The speed probe counts abstentions, includes both seats and reproduces stock camera output',()=>{
  const rows=id=>inspect(tests[id],data(id))
  const raw=score(rows('sample'),2),fit=score(rows('refit'),2),fresh=score(rows('changed'),2)
  assert.deepEqual(shots(tests.sample),shots(tests.refit))
  const old=new Set(shots(tests.sample).map(q=>q.seed))
  assert.ok(shots(tests.changed).every(q=>!old.has(q.seed)))
  assert.deepEqual([raw.ready,raw.exact,fit.ready,fit.exact],[206,69,206,206])
  assert.deepEqual([fresh.seen,fresh.ready,fresh.exact],[672,645,645])
  assert.ok(fresh.mae<.05)
  assert.equal(score(rows('changed'),0).exact,552)
  for(const id of ['sample','refit','changed']){
    const c=tests[id],p=data(id),tasks=shots(c)
    for(const i of [0,1,tasks.length-2,tasks.length-1])assert.deepEqual(play(c,tasks[i],'stock'),p.rows[i])
    p.rows[0].snap[1]=[10000,1,1,0]
    assert.throws(()=>inspect(c,p))
  }
})

test('All training speed combinations cover every opponent, setting and seat',()=>{
  assert.deepEqual(validate('knot'),{seats:240,max:960,parts:1})
  assert.deepEqual(validate('knotlarge'),{seats:13440,max:53760,parts:24})
  const c=config('knotlarge',2)
  const roster={pilots:gear.map(([s,m])=>equip(s,m)),bench:c.bench}
  const wire={...c,pilot:null,bench:null,hash:digest(c),slot:2}
  assert.equal(digest(expandKnot(wire,roster)),digest(c))
  assert.throws(()=>expandKnot({...wire,slot:1},roster))
  assert.throws(()=>expandKnot({...wire,hash:'wrong'},roster))
  for(const seed of [1920100000,1975010000,1782000000])assert.throws(()=>schedule({...c,seed}))
  assert.throws(()=>schedule({...c,adapter:undefined}))
})

test('Pilot weights and matched trajectories survive the JavaScript and PyTorch boundary',()=>{
  const {counts,summary}=load('knot')
  assert.deepEqual(counts,{jobs:957,ticks:712185,decisions:5202,active:239,informative:173})
  assert.equal(summary.count,288)
  assert.ok(summary.worst<1e-6)
  const c=config('knotcheck'),p=data('fixture')
  assert.deepEqual(verify(c,p),{jobs:48,ticks:17076,decisions:138,active:12,informative:4})
  for(const i of [0,1])assert.deepEqual(collect(c,schedule(c)[i],'stock'),p.records[i][2])
  p.records[0][2][1].rows[0][3]=''
  assert.throws(()=>verify(c,p))
})

test('Deployed Knot replays fresh mirror starts without opponent metadata in both seats',()=>{
  const c=setup('knot','dev'),p=read(path('knot','dev'))
  const rows=examine(c,p),tasks=plan(c)
  assert.equal(p.usage.jobs,1344)
  assert.equal(rows.Pilot.length,192)
  assert.deepEqual(c.players.Blind,{...c.players.DoubleQ,blind:true})
  for(const k of ['DoubleQ','Blind','Greedy']){
    const spec={...c,players:{[k]:actor(c,k)}}
    for(const seat of [0,1]){
      const i=rows[k].findIndex(g=>g.seat===seat&&g.changes)
      assert.ok(i>=0)
      assert.deepEqual(match(spec,tasks[i],k),p.records[k][i].slice(0,5))
    }
  }
  assert.equal(rows.DoubleQ.filter(v=>v.changes).length,56)
  assert.equal(rows.Greedy.filter(v=>v.result===1).length,48)
  assert.throws(()=>plan({...c,seed:1970100000}))
  const train=new Set(Object.values(config('knot').bench).map(digest))
  assert.ok(Object.values(setup('knot','transfer').bench).every(p=>!train.has(digest(p))))
})

test('Timing uses identical delivered frames with complete, rotated runs',()=>{
  const t=data('cost')
  assert.equal(t.stage,'knot')
  assert.equal(t.units,'microseconds per delivered frame')
  assert.equal(t.frames,t.streams.reduce((n,q)=>n+q.n,0))
  assert.equal(t.streams.length,16)
  assert.equal(new Set(t.streams.map(q=>q.seed)).size,16)
  assert.equal(t.rounds,5)
  assert.deepEqual(Object.keys(t.results),['Pilot','DoubleQ','Blind','Greedy'])
  for(const r of Object.values(t.results)){
    assert.equal(r.cpu.length,t.rounds)
    assert.equal(r.medianCPU,r.cpu.toSorted((a,b)=>a-b)[2])
    assert.ok(r.medianWall>0&&r.medianWall<=r.p95&&r.p95<=r.p99)
  }
})

test('Knot transfer uses a disjoint roster and settings and reports all active arms',()=>{
  const c=setup('knot','transfer'),p=read(path('knot','transfer'))
  const rows=examine(c,p)
  assert.ok(c.conditions.every(k=>!config('knot').conditions.includes(k)))
  assert.deepEqual([p.usage.jobs,p.usage.ticks],[2016,2097159])
  assert.equal(rows.Pilot.length,288)
  for(const [id,w,l] of [['DoubleQ',99,56],['Pilot',109,59],['Greedy',92,60],['MC',108,52]]){
    assert.equal(rows[id].filter(q=>q.result===1).length,w)
    assert.equal(rows[id].filter(q=>q.result===-1).length,l)
  }
})
