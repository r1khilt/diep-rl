// Passive queue markers in the in-memory simulator. Only aggregate counts
// are written. All callbacks are outside the camera actors.
import assert from 'node:assert/strict'
import {compileAway,referee} from '../away.js'
import {isolated} from '../fairness/round.js'
import {entrants} from './weights.js'
import {loadNet,boosterBuild} from '../../versus/booster.js'
const source=isolated(compileAway()),booster=loadNet('runs/s7/final-boost')
const normal=referee(source)
function point(pattern){
  const matches=source.match(pattern)
  assert.equal(matches?.length,1,'Unsupported native queue version')
  return matches[0]
}
const marker=point(/const\s+at\s*=\s*game\.tick[^;\n]*slot\.delay\s*;/g)
const apply=point(/p\.applyInputs\(a\.mx,[^;\n]*a\.fire\);/g)
const tagged=source.replace(marker,marker+'globalThis.rematchQueue(game.tick,s,at);')
  .replace(apply,'globalThis.rematchApply(game.tick,inst.slots.indexOf(slot),a.at);'+apply)
const observed=referee(tagged)
const totals={seed:1170010000,n:2,limit:48,roleChecks:0,decisions:[0,0],applications:[0,0],replayedTicks:0}
for(let i=0;i<totals.n;i++){
  let starts
  for(const policy of Object.values(entrants))for(const [seat,mode] of ['reverse','final'].entries()){
    const queues=[[],[]],actions=[[],[]]
    globalThis.rematchQueue=(t,s,at)=>queues[s].push([t,at])
    globalThis.rematchApply=(t,s,at)=>actions[s].push([t,at])
    try{
      const job={policy,mode,limit:totals.limit,delay:2,seed:totals.seed+i,stride:2,inspectStart:slots=>{
        const positions=slots.map(({x,y})=>[x,y])
        starts??=positions
        assert.deepEqual(positions,starts)
        assert.deepEqual(slots.map(s=>s.delay),[2,2])
        assert.equal(slots[seat].controller,1)
        assert.equal(slots[1-seat].controller,0)
        assert.equal(slots[seat].tank,policy.build.tank)
        assert.equal(slots[1-seat].tank,23)
      }}
      const r=observed(job)
      assert.deepEqual(r,normal(job))
      assert.equal(r.ticks,totals.limit)
      assert.deepEqual(r.trace[0].tanks[seat].stats,policy.build.stats)
      assert.deepEqual(r.trace[0].tanks[1-seat].stats,boosterBuild(booster).stats)
      for(const s of [0,1]){
        assert.equal(queues[s].length,r.ticks/2)
        assert.ok(queues[s].every(([t,at],i)=>t===2*i&&at===t+3))
        assert.equal(actions[s].length,r.ticks-2)
        assert.ok(actions[s].every(([t,at],i)=>t===i+3&&at===t-i%2))
        totals.decisions[s]+=queues[s].length
        totals.applications[s]+=actions[s].length
      }
      totals.roleChecks++
      totals.replayedTicks+=r.ticks*2
    }finally{
      delete globalThis.rematchQueue
      delete globalThis.rematchApply
    }
  }
}
console.log(JSON.stringify(totals))
