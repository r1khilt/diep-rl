// Use the strongest new spacing rule on the second development block.
// Neither rejected specialist is enabled. Keep Squall's full fallback.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {hash} from '../population/population.js'
import {Squall} from './search.js'
import {path,verifySearch} from './report.js'
import {registration} from './evaluate.js'

export function candidate(record){
  verifySearch(record)
  const Jetty={...Squall,jetty:{mirror:record.mirror}}
  assert.equal(Jetty.vtrace.constant,21)
  assert.ok(!Jetty.vtrace.weights)
  return Jetty
}
if(import.meta.main){
  const record=read('runs/s7/jetty-mirror.json'),actor=candidate(record)
  const lock={...registration('Jetty',actor),search:hash(record)}
  save(path+'selection.json',record)
  save(path+'lock.json',lock)
  save('models/jetty.json',actor)
  console.log(record.chosen,lock)
}
