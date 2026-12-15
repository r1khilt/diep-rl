import test from 'node:test'
import assert from 'node:assert/strict'
import {createAgent} from '../season4/agents.js'
import {duelWorker} from '../sim/episode.js'
import {duel,options} from '../season6/duel.js'
import {job} from '../season7/league.js'
import {z,preset,legal} from '../season7/builds.js'
import {coast} from '../season7/ripple/lanes.js'
import {timing,release} from '../season7/swell/clock.js'
import {endSpeed,tracks} from '../season7/swell/track.js'
import {variants} from '../season7/swell/variants.js'

const seed=940980000
const {Summit,Helm,Guide,Swell}=variants
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' vs '+b)

test('The sampled release window covers both ticks and separates an irregular stream',()=>{
  const state={period:16,offset:4,delay:4,times:[0,3,6,8,11,14]}
  const active=times=>Array.from({length:8},(_,i)=>release({...state,times},i*2)).map(q=>q.active?q.group:null)
  assert.deepEqual(active(state.times),[0,1,null,2,3,4,null,5])
  assert.deepEqual(active([0,2,6,8,10,14]),active(state.times))
  const timer=timing()
  const frame=t=>({entities:t===4?[{color:2,sides:1,radius:14,x:65,y:0}]:[]})
  let stable
  for(let t=0;t<=14;t+=2)stable=timer.observe(frame(t),t)
  assert.equal(stable.kind,'stable')
  assert.equal(stable.group,5)
  assert.equal(stable.delay,4)
  assert.equal(timer.observe(frame(17),17).kind,'jitter')
})

test('Speed inversion corrects for drag and matching charges only intervening collisions',()=>{
  const cruise=41*z
  for(const dt of [1,2,3,4,5]){
    const mean=cruise+(32-cruise)*coast[dt]/dt
    near(endSpeed(mean,dt),cruise+(32-cruise)*.9**dt)
  }
  const prior=[{x:100,y:50,r:14,ally:true,u:25,v:0,bank:[.9,.65,0]}]
  const f={gridX:2,gridY:8,entities:[149,146].map(x=>({x,y:42,radius:14,color:2,sides:1}))}
  const [loose,match]=tracks(f,prior,2,{},{fresh:false})
  assert.equal(loose.paired,undefined)
  assert.ok(match.paired)
  near(match.left,.65)
  near(match.u,endSpeed(24,2))
  assert.ok(tracks(f,prior,6,{},{fresh:false}).every(o=>!o.paired))
})

test('Without a cadence signal the wrapped Helm policy is unchanged',()=>{
  for(const [i,mode] of ['standard','arena','open'].entries()){
    const run=p=>duel({...job(p,Summit,seed+i,0,mode,270),stride:10})
    assert.deepEqual(run(Guide),run(Helm))
  }
  assert.throws(()=>createAgent({...Guide,build:preset(42)},3000),/Summit build|Helm build/)
})

test('Camera shifts and repeats preserve updates on both stable and irregular streams',()=>{
  const make=duelWorker()
  for(const [j,mode] of ['arrival','lag'].entries()){
    const q=options(seed+5+j,mode),policy={...Swell,swell:{collect:true,aim:1}}
    const sim=make(q,j?'center':'arrival',[policy.build,Summit.build])
    const a=createAgent(policy,q.side),b=createAgent(policy,q.side),enemy=createAgent(Summit,q.side)
    let [f,g]=sim.observe(),held,other,samples=0,matches=0
    for(let t=0;t<900;t++){
      if(f&&!f.alive||g&&!g.alive)break
      if(j||t%2===0){
        held=a(f)
        other=enemy(g)
        const copy=f&&{...structuredClone(f),tick:f.tick+194}
        assert.deepEqual(b(copy),held)
        const report=a.pull()
        assert.deepEqual(b.pull(),report)
        if(report){
          samples++
          matches+=report.matched
          assert.equal(report.kind,j?'jitter':'stable')
          assert.ok(report.delay>=2&&report.delay<=10)
        }
        assert.deepEqual(b(copy),held)
        assert.equal(b.pull(),undefined)
      }
      ;[f,g]=sim.step([held,other])
    }
    assert.ok(samples>5,mode+' activated '+samples+' times')
    assert.ok(matches>samples)
  }
})

test('Sampled openings against 47 non-Spread classes retain Helm',()=>{
  const make=duelWorker()
  for(const id of legal.filter(k=>k!==42)){
    const rival={build:preset(id),pilot:{}}
    const sim=make({seed:seed+100+id,side:3000,inputTicks:2},'center',[Helm.build,rival.build])
    const plain=createAgent(Helm,3000),act=createAgent(Guide,3000),enemy=createAgent(rival,3000)
    let [f,g]=sim.observe(),held,other
    for(let t=0;t<125&&f.alive&&g.alive;t++){
      if(t%2===0){
        held=act(f)
        assert.deepEqual(held,plain(f),'Changed input against '+id)
        other=enemy(g)
      }
      ;[f,g]=sim.step([held,other])
    }
  }
})

test('Ribbon preserves every parameter of frozen Helm and applies the selected timing split',async()=>{
  const {read}=await import('../season6/common.js')
  const q=read('season7/swell/ribbon.json')
  assert.deepEqual(q,variants.Ribbon)
  const {swell,...rest}=q
  assert.deepEqual(rest,Helm)
  assert.deepEqual(swell.stable,Guide.swell)
  assert.equal(swell.jitter,undefined)
  assert.deepEqual(variants.Blind.swell,{...swell,rate:0})
})

test('The paired native record contains both seats for each start and reproduces the intervals',async()=>{
  const {read}=await import('../season6/common.js')
  const {analyze}=await import('../season7/swell/report.js')
  const {expand}=await import('../season7/ripple/report.js')
  const data=read('season7/swell/native-results.json')
  assert.equal(data.limit,2250)
  assert.equal(data.settle,false)
  const q=analyze(data).native
  assert.deepEqual(q.Ribbon.score,[41,7,0])
  assert.deepEqual(q.Helm.score,[29,19,0])
  assert.deepEqual(q.Swell.score,[40,8,0])
  assert.deepEqual(q.Blind.score,[33,14,1])
  near(q.Helm.comparison.points.mean,.25)
  assert.equal(q.Helm.comparison.points.starts,24)
  assert.deepEqual(q.Helm.comparison.table,[[28,0,1],[0,0,0],[13,0,6]])
  for(const id of Object.keys(data.games)){
    const rows=expand(data,id)
    assert.equal(new Set(rows.map(r=>r.seed)).size,24)
    assert.equal(new Set(rows.map(r=>r.seed+'/'+r.seat)).size,48)
  }
})

test('The independent primary profile rows replay with frozen Ribbon and all three checkpoints',async()=>{
  const {read}=await import('../season6/common.js')
  const {analyze}=await import('../season7/swell/report.js')
  const {expand}=await import('../season7/ripple/report.js')
  const data=read('season7/swell/primary-results.json')
  const summary=analyze(data)
  assert.deepEqual(summary.arrival.Ribbon.score,[28,4,0])
  assert.deepEqual(summary.lag.Fast.score,[31,1,0])
  near(summary.arrival.Helm.comparison.points.mean,.3125)
  near(summary.lag.Helm.comparison.points.mean,.0625)
  for(const id of Object.keys(data.games)){
    const rows=expand(data,id)
    assert.equal(new Set(rows.map(g=>g.seed)).size,32)
    const q=id==='Ribbon'?read('season7/swell/ribbon.json'):variants[id]
    for(const mode of ['arrival','lag']){
      const g=rows.find(r=>r.condition===mode)
      const replay=duel(job(q,variants[g.enemy],g.seed,g.seat,mode,data.limit))
      assert.equal(replay.result,g.result)
    }
  }
})

test('Separate Summit probes use disjoint starts and both seats',async()=>{
  const {read}=await import('../season6/common.js')
  const {analyze}=await import('../season7/swell/report.js')
  const seen=new Set()
  for(const id of ['native','primary','jitter','steady']){
    const q=read('season7/swell/'+id+'-results.json')
    for(const t of q.tasks)for(let i=0;i<q.n;i++){
      assert.ok(!seen.has(t.seed+i))
      seen.add(t.seed+i)
    }
    if(id==='steady'||id==='jitter'){
      const scores=Object.values(analyze(q))[0]
      assert.equal(q.n,24)
      assert.equal(q.tasks.length,1)
      assert.equal(q.tasks[0].enemy,'Summit')
      assert.deepEqual(scores.Ribbon.score,id==='steady'?[35,13,0]:[39,9,0])
      near(scores.Helm.comparison.points.mean,id==='steady'?11/48:15/48)
    }
  }
})
