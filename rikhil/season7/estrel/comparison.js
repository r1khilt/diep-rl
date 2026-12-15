import assert from 'node:assert/strict'
import {hashes,load,schedule,train} from './games.js'
import {unseen} from './panel.js'

export function comparison(key){
  assert.ok(['leaders','transfer','ablate'].includes(key))
  const {spec,rows,usage}=load(key),jobs=schedule(spec)
  assert.deepEqual(spec.bench,hashes(key==='transfer'?unseen:train))
  assert.deepEqual(spec.players.Estrel,load('local'))
  assert.deepEqual(Object.keys(spec.players),Object.keys(rows))
  const games={}
  let ticks=0
  for(const [id,values] of Object.entries(rows)){
    assert.equal(values.length,jobs.length)
    games[id]=values.map(([result,t,x,y],i)=>{
      assert.equal(result,Number(x>0)-Number(y>0))
      assert.ok(Number.isSafeInteger(t)&&t>0&&t<=1500)
      ticks+=t
      return {...jobs[i],result,ticks:t}
    })
  }
  assert.equal(usage.ticks,ticks)
  assert.equal(usage.games,jobs.length*Object.keys(rows).length)
  return {spec,games}
}
