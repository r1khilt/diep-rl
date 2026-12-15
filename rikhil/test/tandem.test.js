import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {match} from '../season7/polar/bench.js'
import {digest} from '../season7/matched.js'
import {verify as verifyArchive,path,unpack} from '../season7/tandem/archive.js'
import {config,stages} from '../season7/tandem/recipe.js'
import {verify,schedule,hydrate} from '../season7/tandem/collect.js'
import {play} from '../season7/tandem/game.js'
import {choose,names,prediction} from '../season7/tandem/index.js'
import {dataset,score,replaySpec,analyze} from '../season7/tandem/evaluate.js'
import {score as browser} from '../dashboard/study-score.js'

const dev=()=>read('season7/tandem/dev.json')
test('All Tandem shards are disjoint, balanced and complete at each pilot and delivery rate',()=>{
  const used=new Set()
  for(const k of Object.keys(stages)){
    const c=config(k)
    for(let i=0;i<c.parts;i++){
      const spec=config(k,i),jobs=schedule(spec)
      const {pilot,router,bench,...rest}=spec
      const wire={...rest,hash:digest(spec)}
      assert.deepEqual(hydrate(wire,{pilot,router,bench}),spec)
      if(!i)assert.throws(()=>hydrate({...wire,part:1},{pilot,router,bench}))
      assert.equal(jobs.length,c.n*2*c.conditions.length*Object.keys(c.bench).length/c.parts)
      const cells={}
      for(let j=0;j<jobs.length;j+=2){
        const a=jobs[j],b=jobs[j+1]
        assert.deepEqual({...a,seat:1},b)
        assert.equal(a.seat,0)
        assert.ok(!used.has(a.seed))
        used.add(a.seed)
        const key=a.enemy+'/'+a.condition
        cells[key]=(cells[key]??0)+1
      }
      assert.ok(Object.values(cells).every(v=>v===c.n/c.parts))
    }
  }
  assert.throws(()=>schedule({...config('train'),seed:1900000000}))
  assert.throws(()=>schedule({...config('train'),part:16}))
  assert.throws(()=>schedule({...config('train'),parts:3}))
})
test('Choosing by the paired advantage discounts disagreement between fits and retains ties',()=>{
  const a=names.map(()=>1),b=names.map(()=>-2)
  assert.equal(choose([a,b]),0)
  a[3]=1.4;b[3]=-2.3
  assert.equal(choose([a,b]),3)
  assert.equal(choose([a,b],.1),0)
  assert.equal(choose([a,b],0,.8),0)
  a[1]=1.2;b[1]=-1.8
  assert.equal(choose([a,b],0,.8),1)
  assert.throws(()=>choose([a.slice(1)]))
  assert.throws(()=>choose([[...a.slice(1),NaN]]))
  assert.throws(()=>choose([a],-1))
  assert.throws(()=>prediction([],[]))
})

test('Every network reproduces PyTorch outputs on variable-length histories',()=>{
  const p=read(path('pilot')),{counts,parity}=verifyArchive('pilot',p)
  assert.deepEqual([counts.active,counts.informative,counts.jobs],[256,229,2816])
  assert.equal(parity.probes,90)
  assert.ok(parity.worst<3e-7)
  assert.equal(unpack(['AP8='])[0][1],-1)
  p.fits.centered[1].probes[0].values[2]+=1
  assert.throws(()=>verifyArchive('pilot',p))
})
test('Unmodified engine, efficient collector and permanent switches share the same prefix',()=>{
  const c=config('dev'),p=dev(),task=schedule(c)[0]
  const q=verify(c,p)
  assert.deepEqual([q.active,q.informative,q.jobs,q.frames],[256,225,2816,1929])
  for(const i of [0,1,9]){
    const a=play(c,task,i,'stock')
    assert.deepEqual(a,play(c,task,i,'silent'))
    assert.deepEqual(a.history,p.records[0].history)
    assert.equal(a.at,p.records[0].at)
    assert.deepEqual(a.row,p.records[0].rows[i])
  }
  p.records[0].rows.pop()
  assert.throws(()=>verify(c,p))
})
test('The trained actor directly replays switches from the archived continuation table in both seats',()=>{
  const spec=dataset('dev'),p=dev(),{rows}=score(spec,p)
  for(const code of [0,1,9]){
    const i=rows.Paired.findIndex(g=>g.code===code)
    assert.ok(i>=0)
    const c=replaySpec(spec,'Paired')
    for(const j of [i,i^1]){
      const g=rows.Paired[j]
      const result=match(c,g,'Paired')
      assert.deepEqual(result.slice(0,2),[g.result,g.ticks])
    }
  }
})
test('Tandem dashboard pairs real seeds, never credits the hindsight ceiling as a policy',()=>{
  const spec=dataset('dev'),p=dev()
  const {upper,base,pairs}=analyze(spec,p)
  assert.equal(upper,200.5)
  assert.equal(base,145)
  const study=read('dashboard/studies.json').tandemdev
  assert.deepEqual(study.players,Object.keys(spec.players))
  const seeds=study.cells.flatMap(c=>Array.from({length:study.n},(_,i)=>c.seed+i*c.step))
  assert.deepEqual(seeds.toSorted((a,b)=>a-b),p.records.filter(g=>!g.seat).map(g=>g.seed))
  const data=browser(study,'Paired','Pilot')
  assert.deepEqual(data.after,[62,107,87])
  assert.equal(data.delta,pairs.Paired.delta.mean)
  assert.equal(data.lo,pairs.Paired.delta.lo)
  assert.equal(data.hi,pairs.Paired.delta.hi)
})
test('Tandem separates the one-time choice cost from complete pilot frame cost',()=>{
  const {choice,main}=read('season7/tandem/pilot-cost.json')
  assert.equal(choice.n,256)
  assert.equal(choice.changed,100)
  assert.equal(main.rounds,5)
  assert.equal(main.frames,main.streams.reduce((s,g)=>s+g.n,0))
  for(const q of [choice,...Object.values(main.results)]){
    assert.equal(q.medianCPU,q.cpu.toSorted((a,b)=>a-b)[2])
    assert.ok(q.p99>=q.p95&&q.p95>=q.medianWall&&q.medianWall>0)
  }
})

test('The small mirror selector gives up points against five unseen pilots',()=>{
  const p=read('season7/tandem/transfer.json'),spec=dataset('transfer')
  const {counts,pairs,base,upper}=analyze(spec,p)
  assert.deepEqual([counts.jobs,counts.active,counts.informative,base,upper],[4400,400,339,276,359.5])
  const study=read('dashboard/studies.json').tandemtransfer
  assert.ok(study.cells.every(c=>c.step===40))
  const result=browser(study,'Paired','Pilot')
  assert.deepEqual(result.after,[126,42,232])
  assert.equal(result.starts,200)
  assert.ok(Math.abs(result.delta-pairs.Paired.delta.mean)<1e-10&&result.hi<0)
  const {rows}=score(spec,p)
  const live=replaySpec(spec,'Paired')
  const switched=rows.Paired.findIndex(g=>g.code>0)
  assert.ok(switched>=0)
  for(const i of [switched,switched^1]){
    const g=rows.Paired[i]
    assert.deepEqual(match(live,g,'Paired').slice(0,2),[g.result,g.ticks])
  }
})

test('Scaled Tandem compares 24 fits on identical openings and retains exact online choices',async()=>{
  const {compare,variants}=await import('../season7/tandem/compare.js')
  const {spec,games,counts}=compare('transfer')
  assert.equal(counts.jobs,4400)
  assert.equal(games.BothPaired.length,400)
  const subset=read('dashboard/studies.json').tandemtransfer
  const totals=[]
  for(const [v,k] of Object.entries(variants)){
    const fit=read(path('train',v))
    const {counts,parity}=verifyArchive('train',fit,v)
    assert.deepEqual([counts.jobs,counts.ticks,counts.records,counts.active],[157576,118216001,14336,14324])
    assert.equal(parity.decisions,parity.probes*3)
    assert.ok(parity.worst<1e-6)
    const id=k+'Paired',rows=games[id]
    const points=rows.reduce((total,g)=>total+(g.result+1)/2,0)
    totals.push(points)
    const score=browser(subset,id,'Pilot')
    assert.equal(score.starts,200)
    assert.ok(Math.abs(score.av-points/rows.length)<1e-10)
    const task=rows.find(g=>g.code>0)
    assert.ok(task)
    assert.deepEqual(match(replaySpec(spec,id),task,id).slice(0,2),[task.result,task.ticks])
  }
  assert.deepEqual(totals,[273,273,273.5,272])
})
