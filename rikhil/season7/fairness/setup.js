// Optional reproduction of the class-dependent setup draw in Phase's stock
// adapter. This probe never supplies the recorded positions to a policy.
import assert from 'node:assert/strict'
import {native} from '../phase/native.js'
import {compileAway} from '../away.js'
import {roster,isolated} from './round.js'
import {cameras,delay,withoutScore} from './camera.js'

const source=compileAway(),players=roster(16),seed=844000000
const policies=[players.Kestrel,players.Snare]
function displacement(code){
  const play=native(code)
  const runs=[0,1].map(seat=>play({seed,seat,policies,limit:2}))
  assert.equal(runs[0].side,runs[1].side)
  return runs[0].starts.map(([x,y],i)=>Math.hypot(x-runs[1].starts[i][0],y-runs[1].starts[i][1]))
}
const stock=displacement(source),paired=displacement(isolated(source))
assert.deepEqual(paired,[0,0])
delay()
console.log({seed,stock,paired,zoomSamples:cameras(),scoreCensored:withoutScore(players)})
