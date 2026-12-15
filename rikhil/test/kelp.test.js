import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {audit,fileName} from '../season7/kelp/archive.js'
import {panels} from '../season7/kelp/recipe.js'
import {digest} from '../season7/matched.js'
import {verify,negative} from '../season7/expectile/archive.js'
import {plan,check,match} from '../season7/polar/bench.js'
import {table} from '../season7/polar/paired.js'

test('Kelp reuses both Trim behavior clones with four distinct trained recurrent policies',()=>{
  const ref=verify('trimlarge'),{counts,probes,worst,actors}=audit()
  assert.deepEqual(counts,ref.counts)
  assert.deepEqual([counts.jobs,counts.decisions,counts.informative],[104061,447134,9104])
  assert.equal(probes,188)
  assert.ok(worst<1e-5)
  for(const k of ['Sum','Mean']){
    assert.equal(actors[k].nets.length,2)
    const raw=actors[k+'Ratio'],safe=actors[k+'Safe']
    assert.deepEqual(raw.nets,[...actors[k].nets,...ref.arms.Clone.nets.map(negative)])
    assert.deepEqual({...raw,margin:.1},safe)
    assert.deepEqual(panels.first.players[k+'Safe'].pilot.trim,{...safe,warm:72,gate:'rapid'})
  }
})
test('Kelp rejects a switched source, changed comparison counts or unmatched networks',()=>{
  for(const edit of [
    q=>q[0].source='different', q=>q.reverse(),q=>q[0].history[0].pairs++,
    q=>q[2].fit=q[0].fit,q=>q[1].fit.net.hidden++
  ]){
    const q=read(fileName)
    edit(q)
    assert.throws(()=>audit(q))
  }
})
test('All Kelp conditions have balanced seats and separate layouts',()=>{
  const starts=new Set(),pilots=panels.first.players
  for(const c of Object.values(panels)){
    for(const [id,p] of Object.entries(c.players))assert.equal(digest(pilots[id]),digest(p))
    const rows=plan(c)
    for(let i=0;i<rows.length;i+=2){
      const r=rows[i]
      assert.ok(!starts.has(r.seed))
      starts.add(r.seed)
      assert.deepEqual({...r,seat:1},rows[i+1])
    }
  }
})
test('MeanSafe converts three losses on the screen and replays from the archived pilot',()=>{
  const p=read('season7/kelp/first.json'),c=panels.first,g=check(c,p)
  const r=table(g.MeanSafe,g.Vortex,c.seed,false)
  assert.equal(p.usage.jobs,1920)
  assert.equal(r.starts,96)
  assert.deepEqual(r.grid,[[2,0,3],[0,0,0],[0,0,187]])
  for(const seat of [0,1]){
    const i=g.MeanSafe.findIndex((q,i)=>q.seat===seat&&q.result!==g.Vortex[i].result)
    assert.ok(i>=0)
    for(const id of ['Vortex','MeanSafe'])assert.deepEqual(match(c,g[id][i],id),p.records[id][i])
  }
  const cost=read('season7/kelp/cost.json')
  assert.equal(cost.frames,3665)
  assert.equal(cost.streams.length,16)
  assert.deepEqual(Object.keys(cost.results),Object.keys(c.players))
  assert.ok(Object.values(cost.results).every(s=>s.cpu.length===7&&s.p95>=s.medianWall))
})
