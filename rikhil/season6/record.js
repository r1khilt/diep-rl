// One matched start. Record only after the frozen benchmark has finished.
import {strict as assert} from 'node:assert'
import {duel} from './duel.js'
import {fixed,read,save} from './common.js'
const data=read('dashboard/s6-eval.json').records
const bots={...fixed,Tempo:read('models/tempo.json')}
const examples=[['Tempo','Vanguard'],['Vanguard','Vanguard'],['Tempo','Tempo']]
const clips=examples.map(([player,opponent])=>{
  const sample=data.find(r=>r.seed===8300000 && r.seat===0 && r.player===player && r.opponent===opponent)
  const {trace,...game}=duel({...sample,policies:[bots[player],bots[opponent]],stride:2})
  assert.deepEqual(game.hp,sample.hp)
  assert.equal(game.ticks,sample.ticks)
  assert.equal(game.result,sample.result)
  console.log(player,opponent,game.result,game.ticks)
  return {player,opponent,...game,trace}
})
save('dashboard/s6-replays.json',clips)
