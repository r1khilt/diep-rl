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
