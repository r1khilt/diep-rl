import {readStudies} from '../season7/catalog.js'
import assert from 'node:assert/strict'
import test from 'node:test'
import {read} from '../season6/common.js'
import {panels} from '../season7/sirocco/recipe.js'
import {panels as trial,sibling} from '../season7/sirocco/cadence.js'
import {match,check} from '../season7/polar/bench.js'
import {analyze} from '../season7/polar/away.js'
import {table} from '../season7/polar/paired.js'
import {factorial} from '../season7/sirocco/analyze.js'
import {score} from '../dashboard/study-score.js'

const packet=k=>read('season7/sirocco/'+k+'.json')
test('Haven 2 retains uninterrupted two-tick behaviour, including game length and terminal health',()=>{
  const studies=readStudies()
  for(const [key,n,results,minimum] of [
    ['general',48,[15072,790,266],.0099],['shift',32,[7463,382,219],.0343]
  ]){
    const c=panels[key],p=packet(key),g=check(c,p)
    assert.deepEqual(c.players.Haven2,read('models/haven2.json'))
    assert.equal(Object.keys(c.bench).length,n)
    assert.equal(c.conditions.length,14)
    const {after:r,delta}=table(g.Haven2,g.Windrose,c.seed)
    assert.deepEqual([r.w,r.l,r.d],results)
    assert.ok(delta.lo>minimum)
    const view=score(studies['haven'+key],'Haven2','Windrose')
    assert.ok(Math.abs(view.delta-delta.mean)<1e-10&&Math.abs(view.lo-delta.lo)<1e-10)
    for(const [i,j] of g.Haven2.entries())if(['half','near','far','sampled'].includes(j.condition))
      assert.deepEqual(p.records.Haven2[i],p.records.Windrose[i])
    const id=g.Haven2.findIndex((q,i)=>q.result>g.Windrose[i].result)
    assert.ok(id>=0)
    for(const i of [id,id^1]){
      const result=match(c,g.Haven2[i],'Haven2')
      assert.deepEqual(result.slice(0,3),p.records.Haven2[i].slice(0,3))
    }
  }
})

test('The larger factorial comparison detects redundant aim corrections',()=>{
  const c=panels.factorial,p=packet('factorial')
  const interaction=factorial(c,p)['Compass × Align']
  assert.equal(interaction.starts,2016)
  assert.ok(interaction.hi<-.025&&interaction.lo>-.04)
  const f=panels.field,g=check(f,packet('field'))
  const q=table(g.Sirocco,g.Windrose,f.seed)
  assert.ok(q.delta.lo>.008&&q.delta.hi<.015)
  assert.equal(q.starts,4704)
})

test('Neither engine shows a conclusive movement gain at a steady two-tick cadence',()=>{
  const c=trial.cadence,g=check(c,packet('cadence'))
  const q=table(g.HavenTiming,g.Haven2,c.seed)
  assert.equal(q.starts,2016)
  assert.equal(q.changed,229)
  assert.ok(q.delta.lo<0&&q.delta.hi>0)
  const other=analyze(packet('sibling'),sibling)
  for(const id of ['native','settled']){
    const {mean,lo,hi,starts}=other[id].classes.delta
    assert.equal(starts,360)
    assert.ok(mean<-.015&&lo<0&&hi>0)
  }
})
