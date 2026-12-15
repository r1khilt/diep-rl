import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {digest} from '../season7/matched.js'
import {decode,predictor} from '../season7/gust/index.js'
import {compile} from '../season7/memory/network.js'
import {negative,verify,original,path} from '../season7/expectile/archive.js'
import {cases,setup,actor,path as studyPath} from '../season7/expectile/study.js'
import {match,modes} from '../season7/polar/bench.js'
import {verify as results,plan} from '../season7/gust/evaluate.js'

const stages=['trim','knot','train']
test('IQL and Double Q have identical raw training and probe histories',()=>{
  for(const family of stages){
    const entry=read(path(family))
    const {counts,probes,worst,arms}=verify(family,entry)
    const base=original(family)
    assert.deepEqual(counts,base.counts)
    assert.equal(probes,base.summary.count)
    assert.ok(worst<2e-5)
    assert.deepEqual(arms.DoubleQ,base.arms.DoubleQ)
    assert.deepEqual(arms.MC,base.arms.MC)
    assert.equal(arms.Ratio.nets.length,2*arms.IQL.nets.length)
    assert.equal(arms.Clone.nets.length,arms.IQL.nets.length)
    assert.equal(entry.source,digest(base.p))
  }
})
test('Mismatched fits, hyperparameters, rewards and missing probes fail verification',()=>{
  for(const corrupt of [
    a=>a.source='modified',a=>a.pairs.reverse(),a=>a.pairs[0].params.tau=.9,
    a=>a.pairs[0].stats.effective=Infinity,a=>a.pairs[0].manifest='altered',
    a=>a.pairs[0].history.pop(),a=>a.pairs[0].fits.clone.probe.pop(),
    a=>a.pairs[0].fits.actor.probe[0].logits[0][0]++
  ]){
    const packet=read(path('trim'))
    corrupt(packet)
    assert.throws(()=>verify('trim',packet))
  }
})
test('The log ratio subtracts the clone at every step without perturbing recurrent memory',()=>{
  const entry=read(path('knot')),q=entry.pairs[0].fits.clone
  const act=compile(q.net),inverse=compile(negative(q.net))
  const {arms}=verify('knot',entry)
  const ratio=predictor(arms.Ratio)
  const methods=arms.IQL.nets.map((net,i)=>[compile(net),compile(arms.Clone.nets[i])])
  for(const step of q.probe[0].x){
    const packed=new Int8Array(Buffer.from(step,'base64')),x=decode(packed)
    const a=act(x),b=inverse(x)
    assert.equal(a.value,b.value)
    for(const [i,y] of a.logits.entries())assert.ok(Math.abs(y+b.logits[i])<1e-7)
    const scores=new Array(11).fill(0)
    for(const [actor,clone] of methods){
      const left=actor(x).logits,right=clone(x).logits
      for(let i=0;i<11;i++)scores[i]+=left[i]-right[i]
    }
    assert.equal(ratio(packed),scores.indexOf(Math.max(...scores)))
  }
  assert.deepEqual(negative(negative(q.net)),q.net)
})
test('Evaluation schedules use both seats and separate seeds across all IQL panels',()=>{
  const scheduled=new Set()
  for(const [stage,panels] of Object.entries(cases))for(const cfg of Object.values(panels)){
    const c={...cfg,players:{Pilot:{constant:0,stride:cfg.stride},Fixed:{constant:1,stride:cfg.stride}}}
    const tasks=plan(c)
    assert.equal(tasks.length,2*cfg.n*cfg.conditions.length*Object.keys(cfg.bench).length)
    for(let i=0;i<tasks.length;i+=2){
      assert.equal(tasks[i].seat,0)
      assert.deepEqual({...tasks[i],seat:1},tasks[i+1])
      assert.ok(!scheduled.has(tasks[i].seed),stage)
      scheduled.add(tasks[i].seed)
    }
  }
})
test('Every measured first comparison replays through the ordinary camera-only agent registry',()=>{
  for(const stage of stages){
    const c=setup(stage,'first'),p=read(studyPath(stage,'first')),rows=results(c,p)
    const tasks=plan(c)
    assert.throws(()=>actor(c,'unknown'))
    for(const k of ['IQL','Ratio','Clone']){
      const spec={...c,players:{[k]:actor(c,k)}}
      for(const seat of [0,1]){
        const available=tasks.map((q,i)=>[q,i]).filter(([q])=>q.seat===seat&&modes[q.condition])
        const [task,i]=available.find(([,j])=>rows[k][j].changes>0)??available[0]
        assert.deepEqual(match(spec,task,k),p.records[k][i].slice(0,5))
      }
    }
    p.usage.ticks++
    assert.throws(()=>results(c,p))
  }
})
test('Double Q gains against the pilot and IQL on new delayed, stalemate and mirror starts',()=>{
  for(const [stage,count] of [['train',27648],['trim',16128],['knot',11760]]){
    const c=setup(stage,'repeat'),p=read(studyPath(stage,'repeat')),q=results(c,p)
    assert.equal(p.usage.jobs,count)
    const points=k=>q[k].reduce((s,r)=>s+1+r.result,0)
    assert.equal(points('Clone'),points('Pilot'))
    assert.ok(points('DoubleQ')>points('IQL')&&points('DoubleQ')>points('Pilot'))
    for(const seat of [0,1]){
      const i=q.DoubleQ.findIndex((r,i)=>r.seat===seat&&r.result>q.Pilot[i].result&&modes[r.condition])
      assert.ok(i>=0)
      const config={...c,players:{DoubleQ:actor(c,'DoubleQ')}}
      assert.deepEqual(match(config,q.DoubleQ[i],'DoubleQ'),p.records.DoubleQ[i].slice(0,5))
    }
  }
})
test('IQL timing archives use the same streams and full inference rounds for each actor',()=>{
  for(const stage of stages){
    const p=read('season7/expectile/'+stage+'-cost.json')
    assert.equal(p.stage,stage)
    assert.equal(p.streams.length,16)
    assert.equal(p.frames,p.streams.reduce((n,v)=>n+v.n,0))
    assert.equal(p.rounds,5)
    for(const k of ['Pilot','DoubleQ','Clone','IQL','Ratio']){
      const t=p.results[k]
      assert.equal(t.cpu.length,p.rounds)
      assert.equal(t.medianCPU,t.cpu.toSorted((a,b)=>a-b)[2])
      assert.ok(t.medianWall>0&&t.medianWall<=t.p95&&t.p95<=t.p99)
    }
  }
})
