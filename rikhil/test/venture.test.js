import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {duel} from '../season6/duel.js'
import {job} from '../season7/league.js'
import {recipe,digest} from '../season7/venture/config.js'
import {createVenture,menu,probabilities,select,accumulate,initial,size,width} from '../season7/venture/index.js'
import {schedule,reduce,init,update,estimate,replay} from '../season7/venture/learn.js'
import {analyze,schedule as confirmation} from '../season7/venture/evaluate.js'
import {bundle} from '../season7/venture/resume.js'
const c=recipe('pilot'),model=read('season7/venture/local.json'),report=read('season7/venture/pilot.json')
const near=(a,b,e=1e-7)=>assert.ok(Math.abs(a-b)<e,a+' != '+b)
const base={dx:-1,dy:0,fire:true,aimX:.45,aimY:0}
const state={nx:1,ny:0,d:440,ux:1,uy:-4,vx:3,vy:2,x:180,y:0}
const risk=()=>({scores:Array(9).fill(0),pressure:.3})
const vector=()=>Array(size).fill(0)

test('Score derivative and diagonal Fisher agree with exact categorical probabilities',()=>{
  const w=initial().map((v,i)=>v+.3*Math.sin(i))
  for(const moves of [[1,2,3],[1,-1,3],[1,2,-1],[1,-1,-1]]){
    const features=[1,.8,.3,.1,-.3,-.5,.1]
    const m={moves,features},p=probabilities(w,m)
    near(p.reduce((s,x)=>s+x),1)
    const fisher=vector(),expected=vector()
    for(let k=0;k<3;k++){
      if(moves[k]<0){assert.equal(p[k],0);continue}
      const g=vector(),f=vector()
      accumulate(g,f,features,p,k)
      for(let i=0;i<size;i++){
        const diff=a=>Math.log(probabilities(w.map((v,j)=>v+(i===j?a:0)),m)[k])
        near(g[i],(diff(1e-5)-diff(-1e-5))/2e-5)
        expected[i]+=p[k]*g[i]**2
        fisher[i]=f[i]
      }
    }
    fisher.forEach((v,i)=>near(v,expected[i]))
    for(const u of [0,.12,.4,.75,.99999])assert.ok(moves[select(p,u)]>=0)
  }
})

test('Incoming lane veto, distinct commands and invariant features under reflection',()=>{
  const m=menu(state,base,risk(),600)
  assert.equal(m.features.length,width)
  assert.equal(new Set(m.moves).size,3)
  const r=menu({...state,uy:-state.uy,vy:-state.vy},base,risk(),600)
  assert.deepEqual(r.features,m.features)
  assert.deepEqual(r.moves,m.moves.map(i=>i%3+3*(2-Math.floor(i/3))))
  const danger=risk()
  danger.scores.fill(.091)
  danger.scores[m.moves[0]]=0
  assert.deepEqual(menu(state,base,danger,600).moves,[m.moves[0],-1,-1])
})

test('Group baseline isolates terminal outcomes and ignores hidden fields',()=>{
  const ref={result:0,changed:0},row={g:vector(),f:vector(),result:1,changed:2,decisions:3}
  row.g[0]=1
  row.f.fill(1)
  const other={...row,result:-1,g:row.g.map(v=>-v)}
  const games=[ref,row,other],q=estimate(games)
  near(q.grad[0],1.5)
  near(q.base,.5)
  near(q.points,.5)
  const poison=games.map(g=>({...g,get hp(){throw Error('HP')},get seed(){throw Error('seed')},
    get hurt(){throw Error('damage')},get enemy(){throw Error('identity')}}))
  assert.deepEqual(estimate(poison),q)
  const u=update(c,init(),0,games)
  assert.ok(u.state.w[0]>initial()[0])
  const tied=games.map(g=>({...g,result:1}))
  assert.deepEqual(update(c,init(),0,tied).state.w,initial())
})

test('Every viable frame is considered once and no HUD, seat, seed or future action is read',()=>{
  const act=createVenture({...model,venture:{fixed:1,collect:true}},3000,()=>base)
  const frame=tick=>{
    const entities=[[34,415,0],[10,375,33],[10,375,-33],[14,365,0]]
      .map(([radius,x,y])=>({color:15,sides:1,radius,x,y}))
    return {tick,alive:true,gridX:0,gridY:0,entities,get healthFraction(){throw Error('HUD')},
      get seed(){throw Error('seed')},get enemy(){throw Error('identity')},get seat(){throw Error('seat')}}
  }
  for(let t=0;t<130;t++){
    const f=frame(t),a=act(f)
    assert.equal(act(f),a)
    assert.deepEqual([a.fire,a.aimX,a.aimY],[base.fire,base.aimX,base.aimY])
    if(t<64)assert.equal(a,base)
  }
  const sample=act.sample()
  assert.equal(sample.frames,130)
  assert.ok(sample.decisions>=60&&sample.changed>=60)
  assert.equal(sample.first.t,64)
  for(let i=132;i<159;i++)assert.equal(act(frame(i)),base)
  assert.equal(createVenture(model,3000,()=>base).sample,undefined)
  assert.throws(()=>createVenture({...model,venture:{w:initial(),explore:1}},3000,()=>base))
  assert.throws(()=>createVenture({...model,venture:{w:[0]}},3000,()=>base))
})

test('Real matched branches agree before sampling and the no-op gives the exact frozen trajectory',()=>{
  const spec={...recipe('smoke'),seed:1322700000,noise:1327300000}
  const jobs=schedule(spec,0,initial()).slice(0,3)
  const games=jobs.map(g=>duel(g))
  const {sample,...ref}=games[0]
  assert.ok(sample.first&&sample.decisions>0)
  assert.deepEqual(ref,duel(job(c.pilot,c.train.Intercept,jobs[0].seed,0,'standard',spec.limit)))
  assert.deepEqual(games[1],duel(jobs[1]))
  assert.deepEqual(games[1].sample.first,games[2].sample.first)
  assert.notDeepEqual(games[1].sample.g,games[2].sample.g)
  assert.equal(reduce(jobs,games).length,3)
  games[1].sample.first.t++
  assert.throws(()=>reduce(jobs,games))
})

test('Fresh starts, paired seats and independent action streams remain disjoint across runs',()=>{
  const f=recipe('full',0),g=recipe('full',1)
  assert.ok(f.seed+f.rounds*f.starts<=g.seed&&f.noise+4*f.rounds*f.starts<=g.noise)
  const tasks=schedule(f,4,initial())
  const draws=new Set()
  for(let i=0;i<tasks.length;i+=6){
    const group=tasks.slice(i,i+6)
    assert.deepEqual(group.map(q=>q.seat),[0,0,0,1,1,1])
    for(const q of group){
      assert.equal(q.seed,group[0].seed)
      assert.equal(q.policies[1],group[0].policies[1])
      if(q.policies[0].venture.explore)draws.add(q.policies[0].venture.explore)
    }
  }
  assert.equal(draws.size,4*f.starts)
  assert.throws(()=>recipe('full',64))
  assert.throws(()=>schedule({...f,seed:1328000000},0,initial()))
  assert.throws(()=>schedule({...f,held:{Intercept:c.pilot}},0,initial()))
})

test('Update replay rejects incorrect snapshots, partial final results and wrong training config',()=>{
  const spec=recipe('smoke'),total=spec.starts*6
  const records=Array.from({length:total},(_,i)=>({ticks:5,decisions:3,changed:i%3?2:0,
    result:i%3===1?1:0,...(i%3?{g:vector(),f:vector()}:{})}))
  const {state,metrics}=update(spec,init(),0,records)
  const partial={hash:digest(spec),history:[{records,metrics}],state,done:false,usage:{ticks:5*total,jobs:total,ms:3}}
  assert.deepEqual(bundle(spec,partial).previous.state,state)
  assert.throws(()=>replay(spec,partial))
  assert.throws(()=>bundle({...spec,seed:spec.seed+1},partial))
  partial.state.w[0]+=.001
  assert.throws(()=>bundle(spec,partial))
})

test('Stored pilot reproduces the exported policy and paired match scores',()=>{
  assert.equal(report.modelHash,digest(model))
  assert.equal(report.training.hash,digest(c))
  assert.deepEqual(model.venture,{w:report.training.state.avg})
  const q=report.confirmation,tasks=confirmation(q)
  assert.equal(q.usage.jobs,tasks.length*10)
  assert.ok(q.seed>=1328000000)
  for(const [k,rows] of Object.entries(q.returns)){
    near(rows.reduce((s,r)=>s+(1+r)/2,0)/rows.length,q.stats[k].all.points)
  }
  const Intercept=tasks.flatMap(g=>[0,1].map(seat=>({...g,ticks:5,result:0,seat,limit:q.limit})))
  const copy=()=>Intercept.map(g=>({...g,sample:{first:null,frames:5,active:0,decisions:0,changed:0,chosen:[0,0,0]}}))
  const records={Intercept,Press:copy(),Sweep:copy(),Latest:copy(),Venture:copy()}
  records.Press[4].result=1
  assert.throws(()=>analyze(q,records))
  records.Press[4].result=0
  records.Press[0].seat=1
  assert.throws(()=>analyze(q,records))
})

test('Shared-start aggregation rejects overlapping training and mismatched fixed controls',async()=>{
  const {aggregate}=await import('../season7/venture/aggregate.js')
  const second=structuredClone(report)
  assert.throws(()=>aggregate([report,second],100))
  second.training.seed+=50000
  second.training.noise+=50000
  const result=aggregate([report,second],200)
  const all=result.panels.all.Intercept
  near(all.point,report.confirmation.stats.Venture.all.delta.mean)
  assert.deepEqual(all.fixedRuns,all.resampledRuns)
  assert.equal(all.starts,64)
  assert.equal(all.runSD,0)
  const a=second.confirmation.returns.Intercept
  const b=a.findIndex(x=>x!==a[0])
  assert.ok(b>0)
  ;[a[0],a[b]]=[a[b],a[0]]
  assert.throws(()=>aggregate([report,second],100))
})
