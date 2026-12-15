import assert from 'node:assert/strict'
import {digest} from '../matched.js'
import {specs} from './audit.js'
import {load,schedule} from './games.js'

export function comparison(key,data=load(key)){
  const spec=specs()[key]
  assert.deepEqual(data.spec,spec)
  assert.equal(digest(data),load('audit').hashes[key])
  assert.deepEqual(Object.keys(data.rows),Object.keys(spec.players))
  const games={},jobs=schedule(spec)
  let ticks=0
  for(const [id,rows] of Object.entries(data.rows)){
    assert.equal(rows.length,jobs.length)
    games[id]=rows.map(([result,t,hp,other],i)=>{
      assert.equal(result,+(hp>0)-+(other>0))
      assert.ok(t>=1&&t<=1500)
      ticks+=t
      return {...jobs[i],result,ticks:t}
    })
  }
  assert.equal(data.usage.games,jobs.length*Object.keys(games).length)
  assert.equal(data.usage.ticks,ticks)
  return {spec,games}
}
