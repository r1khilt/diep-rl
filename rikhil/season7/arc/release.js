// Export the exact model form used in the original paired simulations.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {identity} from '../sundial/challenger.js'
import {load,model,best,Rapid5} from '../spindle/rock/run.js'

export const Arc=model(load('local'))
export function verify(){
  assert.equal(digest(Rapid5),identity)
  assert.deepEqual(Arc.arc,best(load('search')))
  assert.equal(Arc.arc.safe,true)
  assert.equal(Arc.arc.aim,false)
  assert.equal(Arc.arc.reach,765)
  assert.deepEqual(Arc.build,Arc.pilot.build)
  return Arc
}
if(import.meta.main){
  const op=process.argv[2]??'verify'
  assert.ok(['export','verify'].includes(op))
  const actor=verify(),dest='models/arc.json'
  if(op==='export')save(dest,actor)
  assert.deepEqual(read(dest),actor)
  console.log('Arc',digest(actor))
}
