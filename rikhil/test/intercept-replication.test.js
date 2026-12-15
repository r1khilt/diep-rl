import assert from 'node:assert/strict'
import test from 'node:test'
import {read} from '../season6/common.js'
import {duel,options} from '../season6/duel.js'
import {ids,layout,examples,plan,select,spec,verify} from '../season7/intercept/replication.js'
const archive=read('dashboard/s7-intercept.json')
const films=read('dashboard/s7-paired.json')

test('Independent forecast comparison retains all 6,144 results, lengths and paired intervals',()=>{
  assert.equal(verify(archive),true)
  assert.equal(new Set(plan.map(r=>r.seed)).size,1024)
  assert.equal(plan.length,2048)
  for(let i=0;i<plan.length;i+=2)assert.deepEqual({...plan[i],seat:1},plan[i+1])
  for(const id of ids)assert.equal(archive.scores[id].returns.length,2048)
  for(const k of layout){
    const n=k==='overall'?2048:['held','seen'].includes(k)?1024:256
    assert.equal(select(k,'all').length,n)
    for(const m of spec.modes)assert.equal(select(k,m).length,n/4)
  }
  const {overall,held}=archive.groups
  assert.equal(held.all.gain.starts,512)
  assert.ok(held.all.gain.lo>0)
  for(const m of spec.modes)assert.ok(overall[m].gain.lo>0)
  assert.deepEqual(overall.all.matrix,[[779,123,76],[382,118,44],[361,81,84]])
})

test('The three paired films are reproducible from the scheduled camera policies',()=>{
  assert.equal(films.length,examples.length)
  for(const [j,film] of films.entries()){
    const {seed,seat,condition,enemy,index,runs,side}=film
    assert.equal(index,archive.examples[j])
    assert.deepEqual(plan[index],{seed,seat,condition,enemy})
    assert.equal(side,options(seed,condition).side)
    assert.deepEqual([enemy,runs.SafeStill.result,runs.Intercept.result],examples[j])
    assert.deepEqual(runs.SafeStill.trace[0],runs.Intercept.trace[0])
    for(const id of ['SafeStill','Intercept']){
      const {result,ticks,trace}=duel({policies:[spec.models[id],spec.rivals[enemy]],seed,seat,condition,stride:4,limit:spec.limit})
      assert.deepEqual([result,ticks],[archive.scores[id].returns[index],archive.scores[id].lengths[index]])
      // JSON normalizes negative zero in a recorded trace.
      assert.deepEqual(runs[id],{result,ticks,trace:JSON.parse(JSON.stringify(trace))})
    }
  }
})

test('The public record rejects missing starts, changed scores, model swaps and reselected examples',()=>{
  for(const corrupt of [
    q=>q.scores.Coast.lengths.pop(),q=>q.scores.Intercept.returns[0]=2,
    q=>q.modelHash=q.specHash,q=>q.examples.reverse(),q=>q.groups.held.all.gain.lo=0,
    q=>q.usage.ticks++
  ]){
    const q=structuredClone(archive)
    corrupt(q)
    assert.throws(()=>verify(q,false))
  }
})
