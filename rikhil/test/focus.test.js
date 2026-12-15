import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {digest} from '../season7/matched.js'
import {interval} from '../season7/stats.js'
import {recipe} from '../season7/intercept/config.js'
import {comparison} from '../season7/intercept/challenge.js'
import {schedule} from '../season7/intercept/evaluate.js'
import {recipe as contact} from '../season7/contact/config.js'
import {schedule as choices,packet} from '../season7/contact/evaluate.js'
import {config} from '../season7/squint/config.js'
import {compile} from '../season7/intercept/network.js'
import {signature} from '../season7/intercept/shard.js'
import {compare} from '../season7/drift/report.js'
const saved=k=>read('season7/'+k+'.json')
const both=plan=>plan.flatMap(q=>[0,1].map(seat=>({...q,seat})))
const totals=rs=>[1,-1,0].map(v=>rs.filter(g=>g.result===v).length)

test('four-way Intercept follow-up matches models, ticks and paired score intervals',()=>{
  const q=saved('intercept/robust-test'),pilot=saved('intercept/pilot')
  const a={...pilot.training,model:saved('intercept/local')}
  const b={...saved('intercept/additional').diagnostic,model:saved('intercept/robust')}
  const spec=comparison(recipe('pilot'),a,b,1189700000,16)
  assert.equal(digest(spec),q.hash)
  assert.deepEqual([q.seed,q.n,q.limit],[spec.seed,spec.n,spec.limit])
  const plan=both(schedule(spec))
  let ticks=0
  const rows={}
  for(const [id,model] of Object.entries(spec.models)){
    const scores=q.records[id],s=q.stats[id]
    assert.equal(scores.length,plan.length)
    const list=rows[id]=scores.map(([result,t],i)=>{
      assert.ok(t>0&&t<=q.limit&&Number.isSafeInteger(t)&&[-1,0,1].includes(result))
      ticks+=t
      return {...plan[i],result}
    })
    assert.deepEqual(totals(list),[s.w,s.l,s.d])
    assert.deepEqual(interval(list,rows.SafeStill,4000,q.seed),s.delta)
    assert.equal(s.points,(s.w+s.d/2)/list.length)
    assert.ok(model.build)
  }
  assert.equal(q.usage.ticks,ticks)
  assert.equal(q.usage.jobs,4*plan.length)
  for(const [k,fn] of Object.entries({vsPilot:()=>true,held:r=>spec.held.includes(r.enemy),
    physics:r=>r.condition==='physics',open:r=>r.condition==='open'}))
    assert.deepEqual(q[k],interval(rows.Robust.filter(fn),rows.Intercept.filter(fn),4000,q.seed))
})
test('Contact replication uses the pilot and new starts with seats kept together',()=>{
  const q=saved('contact/repeat'),p=saved('contact/pilot'),model=saved('contact/local')
  assert.equal(q.hash,digest(model))
  assert.equal(q.hash,p.hash)
  const spec=packet(contact(),{...p.training,model},1228200000,32)
  assert.deepEqual([q.seed,q.n,q.limit],[spec.seed,spec.n,spec.limit])
  const plan=both(choices(spec))
  const all={}
  for(const id of Object.keys(spec.models)){
    const s=q.scores[id]
    assert.equal(s.returns.length,plan.length)
    const rows=all[id]=plan.map((r,i)=>({...r,result:s.returns[i]}))
    assert.deepEqual(totals(rows),[s.w,s.l,s.d])
    assert.equal(s.points,(s.w+s.d/2)/plan.length)
    assert.deepEqual(interval(rows,all.Intercept,4000,q.seed),s.delta)
    for(const split of ['seen','held']){
      const filter=g=>spec.held.includes(g.enemy)===(split==='held')
      assert.deepEqual(interval(rows.filter(filter),all.Intercept.filter(filter),4000,q.seed),s[split].delta)
    }
  }
  assert.deepEqual(interval(all.Contact,all.Fixed,4000,q.seed),q.scores.Contact.vsFixed)
  assert.equal(q.usage.jobs,4*plan.length)
})
test('scaled Squint keeps the pilot challenge paired and exposes the burst regression',()=>{
  const {training,net,first,repeat}=saved('squint/scaled')
  const hash=signature(config(1281000000,4096,1050))
  assert.deepEqual([training.hash,first.hash,repeat.hash],[hash,hash,hash])
  const {x,p}=training.report.reference
  compile(net)(x).forEach((v,i)=>assert.ok(Math.abs(v-p[i])<2e-5))
  assert.equal(Object.values(training.report.sizes).reduce((a,b)=>a+b,0),training.usage.labels)
  assert.equal(training.usage.games,8192)
  assert.equal(first.usage.jobs,3072)
  const primary=compare(first,'Squint').all
  assert.deepEqual(primary.scores.Squint,[657,99,12])
  assert.ok(primary.deltas.Pilot.points.lo>.10)
  const small=saved('squint/challenge')
  assert.deepEqual(small.tasks,repeat.tasks)
  assert.deepEqual(small.games.Pilot,repeat.games.Pilot)
  assert.equal(repeat.usage.jobs,2*repeat.games.Pilot.length+repeat.controls.terminals.length)
  const rematch=compare({...repeat,games:{...repeat.games,Small:small.games.Squint}},'Squint')
  assert.deepEqual(rematch.all.scores.Squint,[171,64,5])
  assert.ok(rematch.all.deltas.Small.points.lo<0&&rematch.all.deltas.Small.points.hi>0)
  assert.ok(rematch.burst.deltas.Pilot.points.hi<0)
})
