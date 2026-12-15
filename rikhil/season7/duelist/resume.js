// Recover a full-batch prefix without changing subsequent sampled tactics.
import assert from 'node:assert/strict'
import {rng} from '../../sim/engine.js'
import {shuffled} from '../../season4/net.js'
import {width} from './index.js'
import {digest} from '../matched.js'

export function stream(c,prior){
  const {seed,starts,codes,alternatives,batch,limit,modes}=c
  const random=rng(seed),enemies=Object.keys(c.rivals)
  const draw=()=>[0,...Array.from(shuffled(codes.length,random),k=>codes[k]).slice(0,alternatives)]
  const hash=digest(c)
  if(!prior)return {hash,draw,done:0,rows:[],skipped:0}
  const {usage,rows,done,skipped}=prior
  assert.equal(prior.seed,seed)
  if(prior.hash)assert.equal(prior.hash,hash)
  assert.ok(Number.isInteger(done)&&done>0&&done<starts&&done%batch===0)
  assert.ok(Number.isInteger(skipped)&&skipped>=0&&rows.length+skipped===2*done)
  assert.equal(usage.jobs,2*done*(1+alternatives))
  assert.ok(Number.isSafeInteger(usage.ticks)&&usage.ticks>=usage.jobs&&usage.ticks<=limit*usage.jobs)
  assert.ok(Number.isFinite(usage.ms)&&usage.ms>0)
  let at=0
  for(let i=0;i<done;i++){
    const arms=draw().sort((a,b)=>a-b)
    for(const seat of [0,1]){
      const row=rows[at]
      if(!row||row.seed!==seed+i||row.seat!==seat)continue
      at++
      assert.equal(row.enemy,enemies[i%enemies.length])
      assert.equal(row.mode,modes[Math.floor(i/enemies.length)%modes.length])
      assert.ok(row.x.length===width&&row.x.every(Number.isFinite))
      assert.ok(Number.isSafeInteger(row.t)&&row.t>=0&&row.t<=limit)
      assert.deepEqual(Object.keys(row.outcomes).map(Number),arms)
      assert.ok(Object.values(row.outcomes).every(v=>[-1,0,1].includes(v)))
    }
  }
  assert.equal(at,rows.length,'Rows outside the expected two-seat prefix')
  return {hash,draw,rows:[...rows],done,skipped,previous:{done,hash:digest(prior),usage}}
}
