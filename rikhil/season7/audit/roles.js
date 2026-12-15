// Optional native evaluator audit. Requires the exported final Booster.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {referee,compileAway} from '../away.js'
const roster={Dance:read('models/dance.json'),VTrace:read('season7/vtrace/local.json'),
  Cross:read('season7/vtrace/cross.json'),Echo:read('models/echo.json')}
const play=referee(compileAway()),placements=[]
for(let i=0;i<16;i++){
  const starts=[],policy=roster.Dance
  for(const mode of ['final','reverse']){
    const seat=Number(mode==='final')
    const game=play({seed:74350000+i,policy,mode,limit:30,inspectStart:slots=>{
      assert.deepEqual(slots.map(s=>s.delay),[2,2])
      assert.equal(slots[seat].tank,policy.build.tank)
      assert.equal(slots[1-seat].tank,23)
      assert.equal(slots[seat].controller,1)
      assert.equal(slots[1-seat].controller,0)
      starts.push(slots.map(({x,y})=>[x,y]))
    }})
    assert.equal(game.mode,mode)
  }
  assert.deepEqual(starts[0],starts[1])
  placements.push(starts[0])
}
console.log('Verified equal placements and swapped roles for',placements.length,'starts')
save('runs/s7/role-in.json',{roster,seed:75000000,per:0,versus:200,bothSeats:true})
