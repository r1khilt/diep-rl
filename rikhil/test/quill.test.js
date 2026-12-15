import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {digest} from '../season7/matched.js'
import {check,match,plan} from '../season7/polar/bench.js'
import {table} from '../season7/polar/paired.js'
import {cases,spec} from '../season7/gannet/trim.js'
import {combine} from '../season7/gannet/away.js'

test('Encoders, policy extraction, replication and follow-up have disjoint starts',()=>{
  const seen=new Set()
  for(const k of Object.keys(cases)){
    const c=spec(k)
    for(const row of plan(c)){
      if(row.seat)continue
      assert.ok(!seen.has(row.seed))
      seen.add(row.seed)
    }
  }
  const c=spec('components'),p=read('season7/gannet/components.json'),g=check(c,p)
  assert.equal(p.usage.jobs,11520)
  assert.equal(g.Large.length,1280)
  for(const key of Object.keys(g).filter(k=>k!=='Vortex')){
    const d=table(g[key],g.Vortex,c.seed,false).delta
    assert.ok(d.lo<0&&d.hi>0)
  }
  const cost=read('season7/gannet/trim-cost.json')
  assert.equal(cost.frames,6120)
  for(const v of Object.values(cost.results)){
    assert.ok(v.medianCPU>0&&v.p95>=v.medianWall)
    assert.equal(v.cpu.length,7)
  }
})
test('The actor minus clone challenger is frozen through both replications',()=>{
  const c=spec('likelihood'),g=check(c,read('season7/gannet/likelihood.json'))
  const a=table(g.Ratio,g.Vortex,c.seed,false)
  assert.deepEqual(a.grid,[[50,0,13],[0,10,7],[4,3,1193]])
  const r=spec('quill'),p=read('season7/gannet/quill.json')
  assert.equal(digest(r.players.Ratio),digest(c.players.Ratio))
  const ids=new Set(Object.values(c.bench).map(digest))
  for(const w of Object.values(r.bench))assert.ok(!ids.has(digest(w)))
  const q=check(r,p)
  const b=table(q.Ratio,q.Vortex,r.seed,false)
  assert.deepEqual(b.grid,[[89,1,22],[0,20,11],[17,10,2390]])
  assert.ok(b.delta.lo<0&&b.delta.hi>0)
  for(const seat of [0,1]){
    const i=q.Ratio.findIndex((g,i)=>g.seat===seat&&g.result!==q.Vortex[i].result)
    assert.ok(i>=0)
    assert.deepEqual(match(r,q.Ratio[i],'Ratio'),p.records.Ratio[i])
  }
  for(const mode of ['native','settled']){
    const {spec:s,games:m}=combine('quill',mode,['Vortex','Ratio'])
    assert.deepEqual(s.players,r.players)
    assert.equal(m.Ratio.length,1200)
    const u=table(m.Ratio,m.Vortex,s.seed,false)
    assert.ok(u.delta.lo<0&&u.delta.hi>0)
    assert.equal(u.after.w-u.base.w,1)
    assert.equal(u.changed,9)
  }
})
