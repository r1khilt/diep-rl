import assert from 'node:assert/strict'
import {digest} from '../matched.js'
import {design,tasks,load} from './run.js'
import {league} from './league.js'

// The original runner interleaves cells. Preserve each exact duel seed
// while converting to the contiguous format used by the comparison page.
export function comparison(k,data=load(k)){
  const [seed,n,conditions,bench,players]=k==='league'?league():design(k)
  const schedule=tasks(seed,n,conditions,bench)
  const ids=Object.keys(players),step=conditions.length*Object.keys(bench).length
  assert.deepEqual(ids,data.ids)
  assert.equal(data.rows.length,schedule.length)
  const metrics=load('ledger').stages[k]
  assert.equal(metrics.digest,digest(data))
  const games=Object.fromEntries(ids.map(id=>[id,[]]))
  let total=0
  for(let idx=0;idx<step;idx++)for(let j=0;j<n;j++)for(const seat of [0,1]){
    const i=2*(idx+j*step)+seat
    const [task,arms]=data.rows[i]
    assert.deepEqual(task,schedule[i])
    assert.equal(arms.length,ids.length)
    const {enemy,mode:condition,seed}=task
    for(const [a,[result,ticks]] of arms.entries()){
      assert.ok([-1,0,1].includes(result)&&Number.isSafeInteger(ticks)&&ticks>=1&&ticks<=1500)
      total+=ticks
      games[ids[a]].push({seed,seat,enemy,condition,ticks,result,tank:bench[enemy].build.tank})
    }
  }
  assert.equal(metrics.games,ids.length*schedule.length)
  assert.equal(metrics.ticks,total)
  return {spec:{seed,n,conditions,bench,players,limit:1500},step,games}
}
