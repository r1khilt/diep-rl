import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {digest} from '../season7/matched.js'
import {check,match} from '../season7/polar/bench.js'
import {table} from '../season7/polar/paired.js'
import {panels,training,held,candidates,Vortex,Open,Lead} from '../season7/shoal/probe.js'

test('Shoal changes one Factory controller and preserves the original weights',()=>{
  assert.deepEqual(read('models/vortex.json'),Vortex)
  const changed=structuredClone(Vortex)
  changed.pilot.ballast.pilot.bastion.onlyHalf=false
  assert.deepEqual(changed,Open)
  Object.assign(changed.pilot.ballast.pilot.bastion,{lead:.77,minLead:1.02,extra:1.2})
  assert.deepEqual(changed,Lead)
  for(const p of Object.values(candidates))assert.deepEqual(p.build,Vortex.build)
  assert.equal(new Set([...Object.values(training),...Object.values(held)].map(digest)).size,9)
})
test('Shoal loses its lead against six different Factory pilots in both seats',()=>{
  const records=k=>read('season7/shoal/'+k+'.json')
  const seen=new Set()
  let jobs=0
  for(const [k,c] of Object.entries(panels)){
    const q=records(k),g=check(c,q)
    jobs+=q.usage.jobs
    for(const row of g.Vortex)if(!row.seat){
      assert.ok(!seen.has(row.seed))
      seen.add(row.seed)
    }
    const {delta}=table(g.Lead,g.Vortex,c.seed,false)
    if(k==='alone')assert.ok(delta.mean>0&&delta.lo<0)
    if(k==='half')assert.deepEqual(q.records.Vortex,q.records.Open)
    if(k==='second'){
      assert.ok(delta.hi<0)
      for(const seat of [0,1]){
        const i=g.Lead.findIndex((r,i)=>r.seat===seat&&r.result<g.Vortex[i].result)
        assert.ok(i>=0)
        for(const actor of ['Lead','Vortex'])assert.deepEqual(match(c,g.Lead[i],actor),q.records[actor][i])
      }
    }
  }
  assert.equal(jobs,5348)
})
