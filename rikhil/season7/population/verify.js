import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {register} from './freeze.js'
import {hash} from './population.js'
import {compile} from './report.js'

// Rebuild the report exclusively from archived weights, schedules and per-game
// results. No training, random opponent draw or local runs directory required.
export function audit(snapshot,drawn,result){
  const manifest=register(snapshot)
  const unpack=id=>Object.fromEntries(result.panels[id].ranking.map(r=>[r.name,r.outcomes]))
  const boards={lock:manifest.lock,usage:result.boards,panels:{
    evolving:unpack('evolving'),founders:unpack('founders'),historical:unpack('historical')}}
  const blind={lock:manifest.lock,usage:result.blind,draw:hash(drawn),scores:unpack('blind')}
  assert.deepEqual(compile(snapshot,manifest,drawn,boards,blind),result)
}
if(import.meta.main){
  const snap=read('season7/population/cycle1.json')
  const draw=read('season7/population/cycle1-draw.json')
  audit(snap,draw,read('dashboard/population.json'))
  console.log('Verified the three boards and the paired opponent comparison')
}
