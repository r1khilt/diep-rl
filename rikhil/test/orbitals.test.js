import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {duel} from '../season6/duel.js'
import {job} from '../season7/league.js'
import {compile as frozen,mid,bins} from '../season7/intercept/network.js'
import {choose} from '../season7/intercept/index.js'
import {compile,reflect,treatment,width} from '../season7/orbitals/network.js'
import {sequence,plan,perturb,createOrbitals} from '../season7/orbitals/index.js'
import {recipe} from '../season7/orbitals/config.js'
import {pack,bytes,signature,split,schedule as training} from '../season7/orbitals/shard.js'
import {schedule,parity,analyze} from '../season7/orbitals/evaluate.js'
import {auditSchedule,compare,blockSummary} from '../season7/orbitals/audit.js'
import {digest,sensitivity} from '../season7/orbitals/report.js'

const c=recipe(),model=read('season7/orbitals/local.json'),net=model.orbitals.model
const pilot=read('season7/orbitals/pilot.json')
const near=(x,y,eps=1e-8)=>assert.ok(Math.abs(x-y)<eps,x+' != '+y)
const fire={dx:1,dy:0,fire:true,aimX:.45,aimY:0}
const target={nx:1,ny:0,vx:2,vy:-1,ux:0,uy:0}
const geo={g:1,r:600,h:27,scale:10,line:0,base:0,tilt:.1}
const probs=i=>Float64Array.from({length:bins},(_,j)=>+(j===i))

test('Exported response network matches PyTorch, including reflected actions',()=>{
  assert.equal(digest(model),pilot.two.modelHash)
  assert.equal(signature(c),pilot.one.usage.hash)
  const {reference}=pilot.two.report
  parity(c.pilot,net,reference)
  const predict=compile(net),prior=frozen(c.pilot.intercept.net),x=reference.x
  const fn=predict(x,prior(x.slice(0,36))),y=reflect(x),rev=predict(y,prior(y.slice(0,36)))
  for(const a of [-1,-.37,0,.1,1]){
    const p=fn(a),q=rev(-a)
    near(p.reduce((s,v)=>s+v),1)
    for(const [i,v] of p.entries()){
      assert.ok(v>=0&&v<=1)
      near(v,q[bins-1-i])
    }
  }
  assert.notDeepEqual(fn(-1),fn(1))
  assert.throws(()=>compile({...net,temperature:0}))
  assert.throws(()=>compile({...net,layers:net.layers.slice(1)}))
  assert.throws(()=>predict([],probs(mid)))
  assert.throws(()=>predict(x,[]))
})

test('History uses previous executed actions and resets across losses of sight',()=>{
  const h=sequence(),observe=()=>h.observe(target,geo,{period:17},.5)
  assert.deepEqual(observe().slice(8),Array(12).fill(0))
  assert.equal(observe()[2],30)
  for(let i=1;i<=9;i++)h.commit({...target,vx:i,vy:-i},geo,Math.asin(6*i/geo.r))
  const x=observe()
  assert.deepEqual(x.slice(8),[45,45,-70,80,30,30,-40,50,5,5,10,0])
  assert.deepEqual(x,observe())
  h.reset()
  assert.deepEqual(observe().slice(8),Array(12).fill(0))
})

test('The unchanged forecast exactly reproduces Intercept scoring and blocking',()=>{
  const params={tie:.01,rate:.56,block:.8,protect:2.6}
  const row={x:Array(25).fill(112),y:Array(25).fill(0),bank:Array(25).fill(1),r:14,power:1,threat:4}
  for(const foes of [[],[row]])for(const index of [1,8,15])for(const base of [0,.15,-.25]){
    const q={...geo,base},p=probs(index)
    assert.equal(plan(target,q,()=>p,foes,params),choose(target,q,p,foes,params))
  }
  const q={...geo,base:.22}
  near(plan(target,q,()=>probs(mid),[],params),0)
  for(const d of [-64,-32,0,32,64])near(treatment(q,perturb(q,q.base,d)),d/64)
  near(perturb({...q,r:120},.45,64),.5)
})

test('Camera-only release adapter preserves movement, ignores duplicate ticks and disables after gaps',()=>{
  const act=createOrbitals({...model,orbitals:{model:net,record:true}},3000,()=>fire)
  const frame=tick=>{
    const entities=[[34,415,0],[10,375,33],[10,375,-33],[14,365,0]]
      .map(([radius,x,y])=>({color:15,sides:1,radius,x,y}))
    if(tick%16===2)entities.push({color:2,sides:1,radius:14,x:65,y:0})
    return {tick,alive:true,gridX:0,gridY:0,entities,get healthFraction(){throw Error('HUD')},
      get seed(){throw Error('seed')},get enemy(){throw Error('identity')}}
  }
  for(let t=0;t<156;t++){
    const f=frame(t),a=act(f)
    assert.equal(act(f),a)
    assert.deepEqual([a.dx,a.dy,a.fire],[fire.dx,fire.dy,fire.fire])
    assert.ok(Math.abs(a.aimX)<=1&&Math.abs(a.aimY)<=1)
    if(t<64)assert.equal(a,fire)
  }
  const sample=act.sample()
  assert.ok(sample.active>0&&sample.rows.length>0)
  assert.equal(sample.frames,156)
  assert.equal(sample.randomized,0)
  for(let t=157;t<189;t++)assert.equal(act(frame(t)),fire)
  assert.equal(act.sample().active,sample.active)
})

test('Clean recording is trajectory identical and packs signed 69-byte labels',()=>{
  const task=job({...c.pilot,orbitals:{record:true}},c.train.Tidal,1279700000,0,'standard',450)
  const g=duel(task),{sample,...recorded}=g
  assert.deepEqual(recorded,duel({...task,policies:[c.pilot,c.train.Tidal]}))
  assert.ok(sample.rows.length>0)
  const p=pack(g,task),data=Buffer.from(p.data,'base64'),first=sample.rows[0]
  assert.equal(bytes,69)
  assert.equal(data.length,p.n*bytes)
  assert.equal(p.changed,0)
  for(let i=0;i<width;i++)near(data.readInt8(i),first.x.x[i])
  near(data.readInt16LE(width+3)/16,first.offset,.032)
  near(data.readInt16LE(width+9)/8192,first.base,.00007)
  const row={...first,x:{...first.x,action:-.5,intended:.75,delta:-64}}
  const varied={...g,sample:{...sample,rows:[row]}}
  assert.throws(()=>pack(varied,task))
  const [a]=task.policies
  const q=pack(varied,{...task,policies:[{...a,orbitals:{record:true,explore:1279700100}},c.train.Tidal]})
  const raw=Buffer.from(q.data,'base64')
  assert.deepEqual([0,1,2].map(i=>raw.readInt8(width+i)),[-60,90,-64])
})

test('Training partitions preserve complete seat pairs and disjoint randomization',()=>{
  const f=recipe('full'),g=recipe('full',2,{wave:1,size:'full',model})
  const all=training(f,0,128)
  assert.deepEqual(all,[...training(f,0,37),...training(f,37,91)])
  const seeds=new Set()
  for(const conf of [f,g]){
    const games=training(conf,0,128)
    for(const [i,q] of games.entries()){
      const j=i>>1,explore=q.policies[0].orbitals.explore
      assert.equal(q.seat,i%2)
      assert.equal(q.seed,conf.seed+j)
      if(split(j)!=='train')assert.equal(explore,undefined)
      if(explore!==undefined){
        assert.ok(!seeds.has(explore))
        seeds.add(explore)
      }
    }
    for(const enemy of Object.values(conf.train))for(const mode of conf.modes){
      const matches=games.filter(q=>q.policies[1]===enemy&&q.condition===mode)
      assert.equal(matches.length,16)
      assert.equal(matches.filter(q=>split(q.seed-conf.seed)==='test').length,2)
    }
  }
  assert.equal(seeds.size,160)
  assert.throws(()=>training(f,f.starts,1))
  assert.throws(()=>training({...f,held:{Intercept:model}},0,1))
  assert.throws(()=>training({...f,seed:1278000000},0,1))
})

test('Fresh randomized check pairs each observed shift with its reversed assignment',()=>{
  const jobs=auditSchedule(c,2)
  assert.equal(jobs.length,64)
  assert.equal(new Set(jobs.map(g=>g.policies[0].orbitals.explore)).size,64)
  const row={...geo,offset:20,x:{intended:0,delta:64,action:treatment(geo,perturb(geo,0,64))}}
  const fixed=()=>Float64Array.from({length:17},()=>1/17)
  const result=compare(row,fixed)
  near(result.gainOverBlind,0)
  near(result.gainOverReversed,0)
  near(result.signedResidual,20)
  const a=pilot.audit
  assert.deepEqual(blockSummary(a.blocks,a.repeats),a.metrics)
  assert.ok(a.perturbed<=a.randomized&&a.randomized<a.active)
})

test('Paired confirmation recomputes scores and rejects inconsistent inactive records',()=>{
  const spec=pilot.confirmation,tasks=schedule(spec)
  assert.equal(tasks.length*10,spec.usage.jobs)
  assert.deepEqual(sensitivity(spec,spec.returns),spec.sensitivity)
  assert.equal(new Set(tasks.map(t=>t.seed)).size,tasks.length)
  for(const [k,r] of Object.entries(spec.returns)){
    const points=r.reduce((s,v)=>s+(1+v)/2,0)/r.length
    near(points,spec.stats[k].all.points)
  }
  assert.throws(()=>schedule({...spec,seed:c.seed}))
  const Intercept=tasks.flatMap(t=>[0,1].map(seat=>({...t,seat,ticks:42,result:0})))
  const copy=()=>Intercept.map(g=>({...g,sample:{frames:42,active:0,changed:0,randomized:0}}))
  const records={Intercept,Static:copy(),NoAction:copy(),RoundOne:copy(),Orbitals:copy()}
  records.Static[12].result=1
  assert.throws(()=>analyze(spec,records))
  records.Static[12].result=0
  records.Static[1].seat=0
  assert.throws(()=>analyze(spec,records))
})
