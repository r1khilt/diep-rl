import {test} from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {arms,seen,held} from '../season7/memory/arena.js'
import {report,recipe} from '../season7/audit/role-report.js'

test('The matched architecture report keeps all seven arms, both seats and fresh opponents',()=>{
  const {summary,modes,n}=read('dashboard/s7-memory.json')
  assert.deepEqual(Object.keys(summary),arms)
  const ref=summary.control
  const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-9)
  for(const [id,r] of Object.entries(summary)){
    if(id!=='pilot')assert.equal(r.usage.jobs,8192)
    assert.equal(r.latency.calls,ref.latency.calls)
    assert.ok(r.latency.p50<=r.latency.p95&&r.latency.p95<=r.latency.p99)
    for(const [split,enemies] of Object.entries({seen,held,overall:{...seen,...held}})){
      const stats=r.stats[split],count=Object.keys(enemies).length
      assert.equal(stats.score.starts,n*modes.length)
      assert.equal(stats.w+stats.l+stats.d,2*n*modes.length*count)
      close(stats.score.mean,(stats.w+stats.d*.5)/(stats.w+stats.l+stats.d))
      close(stats.delta.mean,stats.score.mean-ref.stats[split].score.mean)
      close(stats.score.mean,r.per.filter(x=>x.enemy in enemies).reduce((s,x)=>s+x.score,0)/count)
    }
  }
})
test('Role report rejects a missing seat or duplicated seed even at the correct game count',()=>{
  const {roster,seed,versus}=recipe
  const rows=Object.keys(roster).flatMap(id=>['final','reverse'].flatMap(mode=>
    Array.from({length:versus},(_,i)=>({id,mode,seed:seed+150000+i,result:1,delay:2,ticks:400}))))
  const data={...recipe,rows,usage:{jobs:rows.length}}
  assert.equal(report(data).results.Echo.first.w,200)
  rows[0].seed++
  assert.throws(()=>report(data),/paired starts/)
  rows[0].seed--
  rows[0].mode='reverse'
  assert.throws(()=>report(data),/paired starts/)
})
