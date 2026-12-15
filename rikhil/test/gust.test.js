import assert from 'node:assert/strict'
import test from 'node:test'
import {read} from '../season6/common.js'
import {digest} from '../season7/matched.js'
import {actions,createGust,decide,decode} from '../season7/gust/index.js'
import {archive,audit,auditManifest,path,results} from '../season7/gust/archive.js'
import {schedule,verify} from '../season7/gust/shard.js'
import {behavior,collect} from '../season7/gust/game.js'
import {config,stages} from '../season7/gust/recipe.js'
import {panel} from '../season7/gust/panel.js'
import {variants,candidates,spec,report} from '../season7/gust/study.js'
import {trial,plan} from '../season7/gust/evaluate.js'
import {FEATURES,WIDTH} from '../season7/memory/observe.js'

test('Gust collection partitions both seats without crossing the evaluation boundary',()=>{
  const all=new Set()
  for(const key of Object.keys(stages)){
    const spec=config(key)
    let count=0
    for(let i=0;i<spec.parts;i++){
      const rows=schedule(config(key,i))
      for(let j=0;j<rows.length;j+=2){
        const task=rows[j]
        assert.equal(task.seat,0)
        assert.deepEqual({...task,seat:1},rows[j+1])
        assert.ok(!all.has(task.seed))
        all.add(task.seed)
        count+=2
      }
    }
    assert.equal(count,spec.n*Object.keys(spec.bench).length*spec.conditions.length*2)
  }
  assert.throws(()=>schedule({...config('smoke'),seed:1725000000}))
  assert.throws(()=>schedule({...config('smoke'),seed:1850000000}))
})

test('Frozen actions, binary trace collection and fallback are deterministic',()=>{
  const task={seed:1720100123,seat:1}
  const branch=Array.from({length:11},(_,i)=>behavior(task,i))
  assert.equal(new Set(branch.map(f=>f(0))).size,11)
  for(let i=0;i<9;i++)assert.equal(branch[0](i),0)
  const x=Array(actions.length).fill(0)
  assert.equal(decide(x,.01,1),1)
  x[2]=.12
  assert.equal(decide(x,.15,1),1)
  assert.equal(decide(x,.1,1),2)
  assert.throws(()=>decide(x,.1,11))
  assert.throws(()=>decide(x,-1))
  assert.throws(()=>decide([NaN,...x.slice(1)]))
  assert.throws(()=>createGust({constant:1,stride:1},3000,()=>({})))
  const decoded=decode(new Int8Array(FEATURES).fill(-60))
  assert.equal(decoded.length,WIDTH)
  assert.equal(decoded[0],-1)
  assert.equal(decoded[FEATURES],0)
  assert.throws(()=>decode(new Int8Array(FEATURES+1)))
})

test('The efficient camera collector reproduces stock actions, rewards and public observations',()=>{
  const c=config('pilot'),tasks=schedule(c)
  const records=[]
  let jobs=0,ticks=0
  for(const q of tasks.slice(0,4)){
    const group=collect(c,q,'silent')
    assert.deepEqual(group,collect(c,q,'stock'))
    records.push([q.seed,q.seat,group])
    for(const g of group){jobs++;ticks+=g.ticks}
  }
  const data={done:false,hash:digest(c),records,usage:{jobs,ticks}}
  const m=verify(c,data,true)
  assert.ok(m.active>0)
  assert.throws(()=>verify(c,data))
  records.find(q=>q[2].length>1)[2][1].rows[0][2]++
  assert.throws(()=>verify(c,data,true))
})

test('Gust verifies offline manifests and exact MC/Retrace warmup before deployment',()=>{
  const q=archive('pilot'),{summary,counts}=audit('pilot',q)
  assert.equal(counts.jobs,2280)
  assert.equal(counts.decisions,9484)
  assert.equal(summary.count,216)
  assert.ok(summary.worst<2e-5)
  const m=structuredClone(q.manifest)
  m.shards[0].records++
  assert.throws(()=>auditManifest('pilot',m))
  const fit=structuredClone(q)
  fit.fits.mc[0].probe[0].logits[0][0]+=1
  assert.throws(()=>audit('pilot',fit))
  const altered=structuredClone(q)
  altered.fits.mc[0].history[1].loss++
  assert.throws(()=>audit('pilot',altered))
})

test('The pilot replay compares learned actions with both the frozen baseline and Align',()=>{
  const q=archive('pilot'),data=read(path('pilot','pilot'))
  const {comparisons,vsAlign}=results('pilot','pilot',q,data)
  assert.equal(comparisons.DoubleQ.whole.after.w,225)
  assert.equal(comparisons.Align.whole.after.w,240)
  assert.ok(comparisons.DoubleQ.whole.delta.lo>0)
  assert.ok(vsAlign.DoubleQ.delta.hi<0)
  const spec=panel('pilot',audit('pilot',q).arms),tasks=plan(spec)
  for(const id of Object.keys(spec.players))for(const i of [0,1])
    assert.deepEqual(trial(spec,tasks[i],id),data.records[id][i])
  assert.throws(()=>plan({...spec,seed:1720025000}))
})

test('All four network designs use the same 72,618 games and matched fit seeds',()=>{
  const m=archive('train').manifest
  assert.deepEqual(m.counts,{jobs:72618,ticks:20693484,decisions:282303,active:18062,informative:9275})
  for(const v of Object.values(variants)){
    const q=archive('train',v)
    assert.deepEqual(q.manifest,m)
    assert.equal(audit('train',q,v).summary.count,244)
    assert.equal(q.fits.mc.length,2)
    assert.equal(q.fits.retrace.length,2)
  }
  assert.throws(()=>candidates('train',(k,v)=>v==='mlp'?archive('pilot'):archive(k,v)))
  const arms=candidates('train')
  assert.equal(Object.keys(arms).length,9)
  for(const [k,w] of Object.entries(arms))if(k!=='Align'){
    assert.equal(w.nets.length,2)
    assert.equal(w.margin,.045)
    assert.equal(w.fallback,1)
  }
})

test('Scaled development results replay with all fallback choices and two seats',()=>{
  const c=spec('train','dev'),p=read(path('train','dev'))
  const {Pilot,Greedy,Residual}=report(c,p)
  assert.equal(Pilot.base.w,594)
  assert.ok(Pilot.delta.hi<0)
  for(const q of [Greedy,Residual]){
    assert.equal(q.delta.starts,360)
    assert.ok(q.delta.lo<0&&q.delta.hi>0)
  }
  const tasks=plan(c)
  for(const id of Object.keys(c.players))for(const i of [0,1])
    assert.deepEqual(trial(c,tasks[i],id),p.records[id][i])
  const seen=new Set()
  for(const id of ['dev','shift','verify','other','anatomy'])
    for(const t of plan(spec('train',id)))if(!t.seat){
      assert.ok(!seen.has(t.seed))
      seen.add(t.seed)
    }
  assert.throws(()=>plan({...c,adapter:'trim'}))
})

test('Gust inference cost records have matched frame and decision denominators',()=>{
  const {full,decisions,models}=read('season7/gust/cost.json')
  assert.equal(models,digest(candidates('train')))
  assert.equal(full.frames,full.streams.reduce((n,s)=>n+s.n,0))
  assert.equal(decisions.choices,100)
  assert.equal(decisions.sequences,18)
  assert.equal(Object.keys(decisions.costs).length,8)
  for(const [set,n] of [[full.results,full.rounds],[decisions.costs,decisions.rounds]]){
    for(const r of Object.values(set)){
      assert.equal(r.cpu.length,n)
      assert.ok(r.cpu.every(x=>x>0))
      assert.equal(r.medianCPU,r.cpu.toSorted((a,b)=>a-b)[n>>1])
    }
  }
})

test('Unfamiliar timing and rivals confirm the value of keeping the timing rule',()=>{
  let plays=0
  const classes=bench=>new Set(Object.values(bench).map(p=>p.build.tank))
  const train=stages.train,seen=new Set(Object.values(train.bench).map(digest))
  for(const [id,size,w] of [['verify',4608,3873],['shift',2304,2065],['other',2880,2818],['anatomy',4608,4000]]){
    const c=spec('train',id),data=read(path('train',id)),stats=report(c,data)
    const tasks=plan(c)
    assert.equal(tasks.length,size)
    assert.ok(Object.values(c.bench).every(p=>!seen.has(digest(p))))
    if(id==='shift')assert.ok(c.conditions.every(k=>!train.conditions.includes(k)))
    if(id==='other')assert.equal(classes(c.bench).intersection(classes(train.bench)).size,0)
    assert.equal((stats.Residual??stats.BothQ).after.w,w)
    assert.ok(stats.Pilot.delta.hi<0)
    if(id==='anatomy'){
      for(const variant of Object.keys(variants)){
        const diff=stats[variant+'Q vs MC'].delta
        assert.ok(diff.lo>0&&diff.starts===2304)
        const q=stats[variant+'Q'].delta
        assert.ok(q.lo<0&&q.hi>0)
      }
    }else{
      assert.ok(stats.Residual.delta.lo<0&&stats.Residual.delta.hi>0)
      assert.ok(stats.DoubleQ.delta.hi<0)
    }
    for(const k of Object.keys(c.players))for(const i of [0,1])
      assert.deepEqual(trial(c,tasks[i],k),data.records[k][i])
    plays+=data.usage.jobs
  }
  assert.equal(plays,124416)
})
