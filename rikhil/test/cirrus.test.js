import assert from 'node:assert/strict'
import test from 'node:test'
import {execFileSync} from 'node:child_process'
import {read} from '../season6/common.js'
import {check,match,plan} from '../season7/polar/bench.js'
import {table} from '../season7/polar/paired.js'
import {digest} from '../season7/matched.js'
import {cirrus,changeTracking} from '../season7/plover/playable.js'
import {delayedPilot} from '../season7/tern/index.js'
import {panels,players} from '../season7/plover/combined.js'
import {panels as fusion} from '../season7/gannet/fusion.js'
import {cases,combine} from '../season7/plover/wide.js'

test('Cirrus composes the frozen pilot without mutating the original or loading a rival roster',()=>{
  const w=read('models/vortex.json'),before=digest(w)
  const c=cirrus(w)
  assert.equal(digest(c),digest(players.Cirrus))
  assert.deepEqual(c,delayedPilot(players.Halo,'Early'))
  assert.deepEqual(c,delayedPilot(changeTracking(w,{cadence:false}),'Early'))
  assert.equal(digest(w),before)
  assert.throws(()=>cirrus(c))
  assert.throws(()=>cirrus(players.Halo))
  const cost=read('season7/plover/cost.json')
  assert.equal(cost.frames,4631)
  assert.equal(cost.streams.length,24)
  assert.deepEqual(Object.keys(cost.results),Object.keys(players))
  for(const item of Object.values(cost.results)){
    assert.equal(item.cpu.length,7)
    assert.ok(item.p95>=item.medianWall&&item.p99>=item.p95&&item.medianCPU>0)
  }
})
test('Cirrus changes both seats and combines the timing and tracking interventions',()=>{
  const c=panels.join,q=read('season7/plover/join.json'),g=check(c,q)
  const vs=table(g.Cirrus,g.Vortex,c.seed,false)
  assert.deepEqual(vs.grid,[[173,1,159],[0,3,0],[11,1,228]])
  for(const id of ['Early','Halo'])assert.ok(table(g.Cirrus,g[id],c.seed,false).delta.lo>0)
  for(const seat of [0,1])for(const id of ['Early','Halo']){
    const i=g.Cirrus.findIndex((t,i)=>t.seat===seat&&t.result>0&&g[id][i].result<0)
    assert.ok(i>=0)
    assert.deepEqual(match(c,g.Cirrus[i],'Cirrus'),q.records.Cirrus[i])
  }
})
test('Cirrus uses disjoint primary and sibling schedules including follow-ups',()=>{
  const seen=new Set()
  const add=seed=>{
    assert.ok(seed>=1789500000&&seed<1789700000&&!seen.has(seed))
    seen.add(seed)
  }
  for(const c of Object.values(panels))for(const q of plan(c))if(!q.seat)add(q.seed)
  for(const c of Object.values(cases))for(let i=0;i<c.n*Object.keys(c.bench).length;i++)add(c.seed+i)
})
test('A paired CLI example uses the deployed Cirrus and Vortex against Predator',()=>{
  const play=id=>execFileSync(process.execPath,['season6/play.js','1789060036','Predator','half','1','60',id],
    {encoding:'utf8'})
  const won=play('Cirrus'),lost=play('Vortex')
  assert.match(won,/8\.72 s/)
  assert.match(won,/First player won/)
  assert.match(lost,/7\.84 s/)
  assert.match(lost,/Second player won/)
})
test('Mirror responses stay inactive outside the regular two-tick camera',()=>{
  const q=read('season7/gannet/timing.json')
  check(fusion.timing,q)
  assert.equal(q.usage.jobs,3200)
  for(const rows of Object.values(q.records))assert.deepEqual(rows,q.records.Pair)
})
test('Cirrus and Halo share the starts of the secondary simulator',()=>{
  for(const mode of ['native','settled']){
    const {spec,games}=combine('course',mode,['Vortex','Halo','Cirrus','Narrow'])
    assert.equal(Object.keys(spec.bench).length,50)
    assert.deepEqual(games.Cirrus,games.Halo)
    assert.equal(table(games.Narrow,games.Vortex,spec.seed,false).after.w,mode==='native'?1312:1314)
    for(const rows of Object.values(games)){
      assert.equal(rows.length,1400)
      assert.ok(rows.every(r=>r.condition===mode))
    }
  }
})
test('Full-rate and irregular settings use the same 48 frozen opponent weights',()=>{
  const a=fusion.fixedfive,b=fusion.latefive
  assert.equal(Object.keys(a.bench).length,48)
  assert.equal(digest(a.bench),digest(b.bench))
  assert.deepEqual(a.players.Vortex,players.Vortex)
  assert.deepEqual(a.players,b.players)
  for(const [id,w] of [['fixedfive',2226],['latefive',2249]]){
    const c=fusion[id],g=check(c,read('season7/gannet/'+id+'.json'))
    const result=table(g.Vortex,g.Haven2,c.seed,false)
    assert.equal(result.starts,1200)
    assert.equal(result.after.w,w)
    assert.equal(result.delta.lo>1e-7,id==='latefive')
  }
})
