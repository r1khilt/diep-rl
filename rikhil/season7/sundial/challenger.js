// Export one testable challenger without changing the default player.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {check} from '../polar/bench.js'
import {build} from '../builds.js'
import {summary} from './transport.js'
import {Rapid5,panels} from './speed.js'

export const identity='4ad16e0ff129a86746fd35f03cac5bcbfe8dcf290d27aa5fa10708627603d6bf'
export function challenge(){
  assert.equal(digest(Rapid5),identity)
  assert.equal(digest(panels.speed.players.Rapid5),identity)
  assert.deepEqual(Rapid5.build,build(42,[0,7,7,7,5,4,3,0]))
  assert.equal(Rapid5.trim.gate,'rapid')
  assert.equal(Rapid5.trim.nets.length,2)
  assert.equal(Rapid5.trim.warm,72)
  check(panels.speed,read('season7/sundial/speed.json'))
  const {Rapid5:result}=summary('sibling','native')
  assert.ok(result.delta.lo>0)
  return Rapid5
}
if(import.meta.main){
  const cmd=process.argv[2]??'verify'
  assert.ok(['export','verify'].includes(cmd))
  const candidate=challenge(),dest='models/rapid5.json'
  if(cmd==='export')save(dest,candidate)
  assert.equal(digest(read(dest)),identity)
  console.log('Rapid 5',identity,candidate.build)
}
