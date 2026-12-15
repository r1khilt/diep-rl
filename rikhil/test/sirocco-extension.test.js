import assert from 'node:assert/strict'
import test from 'node:test'
import {read} from '../season6/common.js'
import {digest} from '../season7/matched.js'
import {plan,match,check} from '../season7/polar/bench.js'
import {table} from '../season7/polar/paired.js'
import {panels} from '../season7/sirocco/extension.js'
import {panels as original,Haven2} from '../season7/sirocco/recipe.js'
import {panels as compass} from '../season7/compassaim/bench.js'
import {fields} from '../season7/gust/field.js'

test('Verified forecast and timing comparisons use fresh starts on both seats',()=>{
  const all=new Set()
  for(const [group,k,c] of [['compass','breadth',compass.breadth],['gust','mirrors',fields.mirrors],
    ['sirocco','breadth',original.breadth],['sirocco','rhythm',original.rhythm]]){
    const p=read('season7/'+group+'/'+k+'.json'),rows=check(c,p)
    for(const r of rows.Windrose)if(!r.seat){
      assert.ok(!all.has(r.seed))
      all.add(r.seed)
    }
    const id=group==='compass'?'Compass':group==='gust'?'Align':'Haven'
    const result=table(rows[id],rows.Windrose,c.seed)
    if(group==='gust')assert.ok(result.delta.hi<-.06)
    else assert.ok(result.delta.lo>0)
    if(k==='rhythm')assert.deepEqual(p.records.Haven2,p.records.Windrose)
  }
})

test('Sextile transfer uses fresh Rocketeer mutants and no other-class record changes',()=>{
  const seen=new Set(Object.values(panels.exhaust.bench).map(digest))
  assert.equal(seen.size,7)
  for(const v of Object.values(panels.selective.bench))assert.ok(!seen.has(digest(v)))
  const p=read('season7/sirocco/offclass.json')
  check(panels.offclass,p)
  assert.equal(p.records.Haven2.length,940)
  assert.deepEqual(p.records.Haven3,p.records.Haven2)
  const c=panels.exhaust,q=read('season7/sirocco/exhaust.json')
  const g=check(c,q)
  const contrast=table(g.Haven3,g.Haven2,c.seed)
  assert.equal(contrast.starts,980)
  assert.ok(contrast.delta.lo>.011&&contrast.delta.hi<.037)
})

test('Selective Sextile replays through production dispatch, including a changed start and its opposite seat',()=>{
  const c=panels.selective,p=read('season7/sirocco/selective.json')
  assert.deepEqual(c.players.Haven2,Haven2)
  const g=check(c,p),jobs=plan(c)
  for(const [i,task] of jobs.entries()){
    if(!['jitter','short','loss','burst','uneven'].includes(task.condition))
      assert.deepEqual(p.records.Variable[i],p.records.Haven2[i])
  }
  const changed=g.Variable.findIndex((q,i)=>q.result>g.Haven2[i].result)
  assert.ok(changed>=0)
  for(const i of [changed,changed^1])for(const id of ['Haven2','Variable'])
    assert.deepEqual(match(c,jobs[i],id),p.records[id][i])
  const result=table(g.Variable,g.Haven2,c.seed)
  assert.deepEqual(result.grid,[[60,0,27],[0,10,0],[13,0,1654]])
  assert.ok(result.delta.lo>0)
  const versus=table(g.Variable,g.Haven3,c.seed)
  assert.ok(versus.delta.lo<0&&versus.delta.hi>0)
})
