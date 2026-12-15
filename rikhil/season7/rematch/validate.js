// Offline record validation requires only the public result arrays and
// this project's camera actors. No sibling files or Booster tensors.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {plan,recipes} from './plan.js'
import {entrants,controls} from './weights.js'
import {metrics,duplicates} from './stats.js'
import {interval} from '../stats.js'

export function replay(panel,previous){
  const {kind,recipe,ids,hashes,games,scores,usage}=panel
  assert.deepEqual(recipe,recipes[kind])
  const layout=plan(kind,ids,recipe)
  const expected=Object.fromEntries(ids.map(id=>[id,layout.filter(g=>g.id===id)]))
  const rows={}
  for(const [id,hash] of Object.entries(hashes)){
    const weight=entrants[id]??controls[id]
    assert.ok(weight)
    assert.equal(createHash('sha256').update(JSON.stringify(weight)).digest('hex'),hash)
  }
  for(const id of ids){
    assert.ok(hashes[id])
    assert.equal(games[id].length,expected[id].length)
    rows[id]=games[id].map(([result,ticks],j)=>{
      assert.ok([-1,0,1].includes(result))
      assert.ok(Number.isInteger(ticks)&&ticks>=2&&ticks<=recipe.limit&&ticks%2===0)
      return {...expected[id][j],result,ticks,timeout:!result&&ticks>=recipe.limit}
    })
  }
  assert.equal(layout.length,usage.jobs)
  assert.equal(Object.values(rows).flat().reduce((s,g)=>s+g.ticks,0),usage.ticks)
  assert.deepEqual(duplicates(rows),panel.duplicates)
  assert.equal(new Set(layout.map(r=>r.seed)).size,panel.audit.starts)
  if(kind==='settled'){
    assert.equal(previous.kind,'camera')
    assert.deepEqual(previous.hashes,hashes)
    assert.equal(previous.audit.positionDigest,panel.audit.positionDigest)
  }
  for(const id of ids){
    const g=rows[id],reference=id==='Squall'?undefined:rows.Squall
    if(kind==='script'){
      const m=metrics(kind,g.map(q=>({...q,activity:{move:1,created:0,selfDamage:0}})),reference)
      for(const k of ['w','l','d','games','weighted','vsSquall','ticks','points'])assert.deepEqual(m[k],scores[id][k])
      for(const [tank,record] of Object.entries(m.classes)){
        for(const k of ['w','l','d','games','ticks','points'])assert.equal(record[k],scores[id].classes[tank][k])
      }
    }else{
      const m=metrics(kind,g,reference)
      if(kind==='settled'){
        const baseline=g.map((r,i)=>({...r,result:previous.games[id][i][0]}))
        m.vsNative=interval(g,baseline,4000,1170090002)
      }
      assert.deepEqual(m,scores[id])
    }
  }
  return rows
}
