// Assemble only the final, corrected rows. Never treat the duplicate arm
// as a second control or a new layout.
import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {Rapid5,Five,penta,all,schedule,file} from './game.js'
export function compare(key,data=read(file(key+'-rows'))){
  assert.ok(['confirm','strict-confirm'].includes(key))
  const strict=key==='strict-confirm'
  const [seed,n,bench]=strict?[2116000000,3,penta(2116100000,6,false)]:[2114000000,4,penta(2114100000,5)]
  const Tack={...Rapid5,tack:read(file(strict?'directed':'timed'))}
  const players={Rapid5,Tack,Five},spec={players,bench,seed,n,conditions:all,limit:1500}
  const games={Rapid5:[],Tack:[],Five:[]}
  const tasks=Array.from(schedule(seed,n,bench))
  assert.equal(data.length,tasks.length)
  for(const [i,q] of tasks.entries()){
    const r=data[i]
    assert.equal(r.Rapid5.changes,0)
    assert.deepEqual(Object.keys(r).sort(),Object.keys(players).sort())
    for(const id of Object.keys(games)){
      const g=r[id]
      for(const k in q)assert.equal(g[k],q[k])
      assert.ok(g.ticks>0&&g.ticks<=spec.limit&&Number.isInteger(g.ticks))
      assert.ok(g.hp.every(Number.isFinite))
      assert.equal(g.result,+(g.hp[0]>0)-+(g.hp[1]>0))
      assert.equal(g.timeout,g.hp.every(x=>x>0))
      if(g.timeout)assert.equal(g.ticks,spec.limit)
      games[id].push({...q,tank:bench[q.enemy].build.tank,result:g.result,ticks:g.ticks})
    }
  }
  return {spec,games}
}
