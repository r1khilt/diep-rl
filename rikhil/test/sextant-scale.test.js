import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {digest} from '../season7/matched.js'
import {packet} from '../season7/sextant/recipe.js'
import {verify,dashboard} from '../season7/sextant/scaled.js'
const get=k=>read('season7/sextant/'+k+'.json')
const fit=get('scale'),train=get('scale-train'),dev=get('scale-dev')
test('Larger fit replays all decisions, evaluates every model and reconciles fourteen shards',()=>{
  const s=dashboard(fit,train,dev,get('latency'))
  assert.deepEqual(s,read('dashboard/s7-scale.json'))
  assert.equal(s.selected,'full')
  assert.deepEqual(s.train,{jobs:160932,ticks:59073531})
  assert.deepEqual(s.dev,{jobs:24752,ticks:9215339})
  assert.equal(s.summary.full.w,3267)
  assert.equal(s.summary.full.d,38)
  assert.equal(s.summary.full.l,279)
  assert.equal(s.summary.full.compared.starts,1792)
  assert.equal(s.summary.mean_gru.disagreed,515)
  assert.ok(s.summary.mean_gru.compared.lo<0&&s.summary.mean_gru.compared.hi>0)
  assert.equal(s.summary.full.compared.mean,0)
  assert.ok(s.summary.OldGRU.compared.lo>0)
  assert.equal(s.summary.family.mean,s.summary.OldTable.mean)
  assert.ok(s.hindsight>s.summary.full.mean&&s.hindsight<1)
})
test('The expanded run withholds complete rival policies and corrects no scores in hindsight',()=>{
  const train=new Set(Object.values(packet('train').bench).map(digest))
  assert.equal(train.size,63)
  assert.equal(Object.keys(packet('dev').bench).length,28)
  for(const p of Object.values(packet('dev').bench))assert.ok(!train.has(digest(p)))
  const q=structuredClone(dev)
  const expected=fit.out.setup.sha256[1]
  assert.throws(()=>verify(q,'dev','wrong digest'))
  q.sources.reverse()
  assert.throws(()=>verify(q,'dev',expected))
  q.sources.reverse()
  q.history[0][0][0][4]=Infinity
  assert.throws(()=>verify(q,'dev',expected))
  q.history[0]=dev.history[0]
  q.rows[0][2][0]++
  assert.throws(()=>verify(q,'dev',expected))
})
