import assert from 'node:assert/strict'
import test from 'node:test'
import {read} from '../season6/common.js'
import {createAgent} from '../season4/agents.js'
import {digest} from '../season7/matched.js'
import {builds} from '../season7/lagoon/build.js'
import {comparison} from '../season7/lagoon/comparison.js'
import {check,plan,match} from '../season7/polar/bench.js'
import {actors,panels,field} from '../season7/strand/study.js'
import {lagoon,slower} from '../season7/strand/playable.js'
import {cases,combine,path} from '../season7/strand/away.js'
import {table} from '../season7/polar/paired.js'

test('The arena and the training harness use the exact same durable builds and control stack',()=>{
  const v=read('models/vortex.json'),p=read('season7/lagoon/local.json'),before=digest(v)
  assert.deepEqual(slower(v,1),actors.One)
  assert.deepEqual(lagoon(v,p),actors.Lagoon)
  assert.deepEqual(lagoon(v,p,true),actors.Strand)
  assert.equal(digest(v),before)
  assert.throws(()=>slower(v,3))
  assert.throws(()=>lagoon(actors.One,p))
  assert.throws(()=>lagoon(v,{...p,id:'One'}))
  for(const mutate of [
    w=>w.lagoonPolicy.box.speed=4,w=>w.lagoonPolicy.round.lead=Infinity,w=>w.build.stats[5]=0,
    w=>w.lagoonPolicy.round.fixed=3,w=>w.lagoon=true,w=>w.lagoonPolicy.box=null
  ]){
    const q=structuredClone(actors.Lagoon)
    mutate(q)
    assert.throws(()=>createAgent(q,3600))
  }
})
test('Every historical Lagoon panel keeps the original seat and layout after reordering',()=>{
  for(const k of ['screen','adapt','repeat','league']){
    const {spec,step,games}=comparison(k)
    for(const r of Object.values(games)){
      for(let i=0;i<r.length;i+=2){
        assert.equal(r[i].seat,0)
        assert.equal(r[i+1].seat,1)
        assert.equal(r[i+1].seed,r[i].seed)
        if(i%(2*spec.n))assert.equal(r[i].seed-r[i-2].seed,step)
      }
    }
    if(!games.Lagoon)continue
    for(const seat of [0,1]){
      const task=games.Lagoon.find((g,i)=>g.seat===seat&&g.result!==games.Two[i].result)
      assert.ok(task)
      const result=match({...spec,players:actors},task,'Lagoon')
      assert.deepEqual(result.slice(0,2),[task.result,task.ticks])
    }
  }
  const data=read('season7/lagoon/repeat.json')
  data.rows[0][0].seed++
  assert.throws(()=>comparison('repeat',data))
})
test('Strand crosses speed, learning and tracking without sharing seeds with its sibling engine',()=>{
  assert.equal(Object.keys(field).length,48)
  assert.deepEqual(builds.Two.build,actors.Strand.build)
  const seen=new Set()
  function add(seed){
    assert.ok(seed>=1796000000&&seed<1796500000&&!seen.has(seed))
    seen.add(seed)
  }
  for(const c of Object.values(panels))for(const q of plan(c))if(!q.seat)add(q.seed)
  for(const c of Object.values(cases))for(let i=0;i<c.n*Object.keys(c.bench).length;i++)add(c.seed+i)
  const c=panels.first,q=read('season7/strand/first.json'),g=check(c,q)
  assert.equal(q.usage.jobs,1440)
  assert.equal(g.Lagoon.filter(v=>v.result>0).length,205)
  assert.equal(g.Vortex.filter(v=>v.result<0).length,36)
  for(const seat of [0,1]){
    const i=g.Lagoon.findIndex((v,i)=>v.seat===seat&&v.result!==g.Vortex[i].result)
    assert.ok(i>=0)
    for(const id of ['Vortex','One','Two','Lagoon','Strand'])assert.deepEqual(match(c,g.Lagoon[i],id),q.records[id][i])
  }
  const cost=read('season7/strand/cost.json')
  assert.equal(cost.rounds,7)
  assert.equal(cost.frames,6974)
  assert.deepEqual(Object.keys(cost.results),Object.keys(actors))
})
test('The second simulator compares each durable build with both tracking controls on identical starts',()=>{
  const keys=['Vortex','Haven2','One','Two','Lagoon','Strand','Halo','Plover']
  for(const mode of ['native','settled']){
    const {spec,games:g}=combine('roster',mode,keys)
    for(const k of keys){
      assert.equal(g[k].length,768)
      assert.ok(g[k].every((r,i)=>r.seat===i%2&&r.condition===mode))
    }
    const {after,delta}=table(g.Strand,g.Halo,spec.seed,false)
    assert.equal(after.l,31)
    assert.ok(delta.lo<0&&delta.hi>0)
    assert.ok(table(g.Halo,g.Vortex,spec.seed,false).delta.lo>0)
    assert.ok(table(g.Strand,g.Lagoon,spec.seed,false).delta.lo>0)
  }
  assert.throws(()=>combine('roster','native',keys,k=>{
    const q=read(path('roster',k))
    if(k==='Halo')q.records.Halo[0][3]++
    return q
  }))
})
