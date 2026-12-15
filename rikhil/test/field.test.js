import {readStudies} from '../season7/catalog.js'
import assert from 'node:assert/strict'
import test from 'node:test'
import {read} from '../season6/common.js'
import {combine,parts,report,composition} from '../season7/sundial/field.js'
import {panels} from '../season7/sundial/rapid.js'
import {match} from '../season7/polar/bench.js'
import {score} from '../dashboard/study-score.js'

const data=combine()
test('Every class has the same 14 settings and 224 seat games per controller',()=>{
  const {spec,games,usage}=data
  assert.deepEqual(usage,{jobs:32256,ticks:10523354})
  const out=report(data,'Rapid5'),q=out.whole
  assert.deepEqual(q.grid,[[162,51,323],[23,45,98],[246,118,9686]])
  assert.equal(q.starts,5376)
  assert.ok(q.delta.lo>0&&q.delta.hi<.012)
  for(const x of Object.values(out.opponents))assert.equal(x.starts,112)
  const sensitivity=composition(out.opponents,spec.seed)
  assert.deepEqual([sensitivity.better,sensitivity.worse],[22,16])
  assert.ok(sensitivity.minOmitOne>.005&&sensitivity.maxOmitOne<.009)
  assert.ok(sensitivity.lo>0&&sensitivity.hi<.015)
  assert.deepEqual(Object.values(out.groups).map(g=>g.starts),[1920,1920,1536])
  const s=readStudies().rapidfield,v=score(s,'Rapid5','Haven2')
  for(const key of ['lo','hi'])assert.ok(Math.abs(v[key]-q.delta[key])<1e-10)
  assert.deepEqual(v.grid,q.grid)
  assert.deepEqual(score(s,'Rapid5','Haven2',{enemy:'SpreadShot'}).after,[60,101,63])
  assert.equal(games.Rapid7.length,10752)
})
test('Changing any packet invalidates the merged panel, while stored games replay in both seats',()=>{
  const get=k=>read('season7/sundial/'+k+'.json')
  for(const k of parts){
    assert.throws(()=>combine(id=>get(id===k?parts[(parts.indexOf(k)+1)%3]:id)))
    const q=get(k),c=panels[k]
    for(const seat of [0,1]){
      const i=q.records.Rapid5.findIndex(([r,t],j)=>j%2===seat&&t<400&&r!==q.records.Haven2[j][0])
      assert.ok(i>=0)
      const g=data.games.Rapid5.filter(r=>c.conditions.includes(r.condition))[i]
      assert.deepEqual(match(c,g,'Rapid5'),q.records.Rapid5[i])
    }
  }
})
