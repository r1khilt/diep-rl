import assert from 'node:assert/strict'
import test from 'node:test'
import {read} from '../season6/common.js'
import {panels,Zephyr,Marginal,Single,Swap} from '../season7/zephyr/recipe.js'
import {report} from '../season7/zephyr/report.js'
import {plan,match} from '../season7/polar/bench.js'
import {Windrose} from '../season7/windrose/recipe.js'
const load=k=>read('season7/zephyr/'+k+'.json')

test('Zephyr controls isolate forecast conditioning and the mirror handoff',()=>{
  const {lodestar,...prior}=Zephyr
  const {lodestar:alt,...same}=Marginal
  const {prismarc,...core}=Zephyr
  assert.equal(lodestar.mode,'conditional')
  assert.equal(alt.mode,'marginal')
  assert.deepEqual(lodestar.model,alt.model)
  assert.deepEqual(same,Windrose)
  assert.deepEqual(prior,Windrose)
  assert.deepEqual(core,Single)
  assert.equal(prismarc.rules.regular,'Orbit')
  assert.deepEqual(Swap.prismarc.experts.Orbit.lodestar,lodestar)
})

test('Zephyr matches the stored baselines and keeps starts disjoint',()=>{
  const seen=new Set()
  for(const [k,c] of Object.entries(panels)){
    for(const {seed,seat} of plan(c))if(seat===0){
      assert.ok(!seen.has(seed))
      seen.add(seed)
    }
    const r=report(k)
    if(k==='mirror'){
      assert.equal(r.Zephyr.whole.changed,32)
      assert.equal(r.Zephyr.whole.after.w,508)
      assert.equal(r.Marginal.whole.changed,28)
      assert.equal(r.Single.whole.after.w,478)
      assert.equal(r.Swap.whole.after.w,483)
      for(const a of Object.values(r))assert.ok(a.whole.delta.lo<0&&a.whole.delta.hi>0)
    }
    if(k==='field')assert.equal(r.Zephyr.whole.changed,1)
    if(k==='variants'||k==='timing')for(const a of Object.values(r)){
      assert.equal(a.whole.tickChanges,0)
      assert.equal(a.whole.changed,0)
    }
  }
})

test('Zephyr replays a changed outcome and its paired seat, including the untouched pilot',()=>{
  const c=panels.mirror,q=load('mirror'),tasks=plan(c)
  const index=q.records.Zephyr.findIndex((r,i)=>r[0]!==q.records.Windrose[i][0])
  assert.ok(index>=0)
  for(const id of ['Windrose','Zephyr'])for(const i of [index,index^1])
    assert.deepEqual(match(c,tasks[i],id),q.records[id][i])
  q.records.Zephyr.pop()
  assert.throws(()=>report('mirror',q))
})
