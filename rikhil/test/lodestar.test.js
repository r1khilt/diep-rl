import test from 'node:test'
import assert from 'node:assert/strict'
import {createAgent} from '../season4/agents.js'
import {duelWorker} from '../sim/episode.js'
import {options} from '../season6/duel.js'
import {read} from '../season6/common.js'
import {recipe,players} from '../season7/lodestar/recipe.js'
import {compose,schedule} from '../season7/lodestar/pilot.js'
import {createLodestar} from '../season7/lodestar/index.js'
import {pilot,report} from '../season7/lodestar/report.js'
import {digest} from '../season7/matched.js'

test('the swap preserves all existing fields and only alters action conditioning',()=>{
  const {lodestar,...base}=players.Lodestar
  assert.deepEqual(base,players.Facets)
  assert.deepEqual(players.Marginal,{...players.Lodestar,lodestar:{...lodestar,mode:'marginal'}})
  assert.throws(()=>createLodestar({...players.Lodestar,lodestar:{...lodestar,mode:'other'}},3000,()=>{}))
})
test('local wrapper order matches stock, held frames are idempotent and half rate bypasses the swap',()=>{
  const seed=1449100000,other=recipe().bench.Orbitals
  const sim=duelWorker()(options(seed),'center',[players.Facets.build,other.build])
  const stock=createAgent(players.Facets,3000),rival=createAgent(other,3000)
  const clone=compose(players.Facets,3000)
  const half=Object.values(players).map(p=>compose(p,3000))
  let f=sim.observe(),ticks=0
  while(ticks<180&&f.every(p=>p.alive)){
    const action=stock(f[0])
    assert.deepEqual(clone(f[0]),action)
    if(ticks%2===0){
      const actions=half.map(fn=>fn(f[0]))
      for(const [i,a] of actions.entries()){
        assert.deepEqual(a,actions[0])
        assert.deepEqual(half[i](f[0]),a)
      }
    }
    f=sim.step([action,rival(f[1])])
    ticks++
  }
  assert.ok(ticks>64)
})
test('replication uses distinct starts, actors and rivals',()=>{
  const used=new Set()
  for(let i=0;i<=6;i++){
    const q=recipe(i),jobs=schedule(q)
    assert.equal(new Set(Object.values(q.bench).map(digest)).size,Object.keys(q.bench).length)
    assert.equal(jobs.length*3,i?6912:432)
    for(const [j,g] of jobs.entries()){
      if(j%2){assert.deepEqual(g,{...jobs[j-1],seat:1});continue}
      assert.ok(!used.has(g.seed)&&g.seed>=1440000000&&g.seed<1450000000)
      used.add(g.seed)
    }
  }
})

test('pilot archive reconciles and swaps preserve timing-control results and durations',()=>{
  const data=read('season7/lodestar/pilot.json')
  const groups=report(pilot(data))
  for(const id of ['Lodestar','Marginal']){
    assert.equal(groups.half[id].changed,0)
    assert.equal(groups.jitter[id].changed,0)
    assert.ok(groups.full[id].changed>0)
  }
})

test('The six Lodestar shards reproduce the registered comparison and its timing controls',async()=>{
  const {analyze}=await import('../season7/lodestar/archive.js')
  const {shards,result}=read('season7/lodestar/large.json')
  assert.deepEqual(JSON.parse(JSON.stringify(analyze(shards))),result)
  assert.deepEqual([result.jobs,result.ticks],[41472,28944859])
  assert.equal(result.groups.full.Lodestar.w,6526)
  assert.equal(result.groups.full.Facets.w,6159)
  for(const k of ['half','jitter'])for(const actor of ['Lodestar','Marginal'])
    assert.equal(result.groups[k][actor].changed,0)
  assert.ok(result.conditional.lo>0&&result.conditional.starts===4608)
  assert.throws(()=>analyze(shards.slice(1)))
  assert.throws(()=>analyze(shards.toReversed()))
})
