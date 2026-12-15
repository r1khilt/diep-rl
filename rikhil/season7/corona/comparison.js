import assert from 'node:assert/strict'
import {load,schedule,hashes} from './games.js'
import {learning,unseen} from './panel.js'
import {lineup,variants} from './evaluate.js'

// Retain the originally evaluated Estrel preset alongside the version with
// School aim. The late control must replay exactly the same opponent hashes,
// seats, starting positions and camera settings as the first four arms.
export function study(k){
  assert.ok(['leaders','transfer','ablate'].includes(k))
  const q=load(k),{spec}=q
  assert.deepEqual(spec.bench,hashes(k==='transfer'?unseen:learning))
  assert.deepEqual(spec.players,k==='ablate'?variants():lineup())
  const jobs=schedule(spec),players={},games={}
  function append(record){
    const {spec:config,rows,usage}=record
    assert.deepEqual(Object.keys(rows),Object.keys(config.players))
    assert.equal(usage.games,Object.keys(rows).length*jobs.length)
    let total=0
    for(const [key,results] of Object.entries(rows)){
      assert.ok(!Object.hasOwn(players,key))
      assert.equal(results.length,jobs.length)
      players[key]=config.players[key]
      games[key]=jobs.map((task,i)=>{
        const [result,ticks,hp,other]=results[i]
        assert.ok(Number.isFinite(hp)&&Number.isFinite(other))
        assert.equal(result,Number(hp>0)-Number(other>0))
        assert.ok(Number.isInteger(ticks)&&ticks>=1&&ticks<=1500)
        total+=ticks
        return {...task,result,ticks}
      })
    }
    assert.equal(total,usage.ticks)
  }
  append(q)
  if(k!=='ablate'){
    const second=load(k+'Estrel')
    assert.deepEqual(second.spec,{...spec,players:{Estrel:{estrel:true}}})
    append(second)
  }
  return {spec:{...spec,players},games}
}
