// Tiny optional smoke test. Only counts are printed.
import assert from 'node:assert/strict'
import {compileAway} from '../away.js'
import {entrants} from './weights.js'
import {execute} from './sim.js'
const seed=1170000000,source=compileAway(),limit=2250
const script=execute('script',10,source),booster=execute('booster',limit,source)
let origin,games=0,ticks=0
function record(g){
  origin??=g.positions
  assert.deepEqual(g.positions,origin)
  games++
  ticks+=g.ticks
}
for(const fast of [false,true])record(script({id:'Squall',enemy:42,seed,fast,seat:0}))
for(const id of Object.keys(entrants))for(const seat of [0,1])record(booster({seed,id,seat}))
console.log(JSON.stringify({seed,games,ticks}))
