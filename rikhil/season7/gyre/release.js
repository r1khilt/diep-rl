// Deploy the same speed-five controller used for the paired trial. The
// exported file contains only the build and its component policies.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {check} from '../polar/bench.js'
import {digest} from '../matched.js'
import {Variable} from '../sirocco/extension.js'
import {Rapid5} from '../sundial/speed.js'
import {bench} from './recipe.js'
import {specialist} from './genome.js'
import {Dual5,qualified,panels} from './paired.js'

export function verified(){
  const {prismarc:{experts,rules}}=Dual5.ballast.pilot
  assert.deepEqual(Dual5.build,Rapid5.build)
  assert.deepEqual(Dual5.trim,Rapid5.trim)
  assert.equal(rules.regular,'Gyreregular')
  assert.equal(rules.half,'Gyrehalf')
  assert.equal(rules.gaps,Variable.prismarc.rules.gaps)
  assert.deepEqual(experts.Gyrehalf,specialist(bench.Windrose,qualified.gene))
  assert.deepEqual(experts.Gyrehalf,specialist(Variable,qualified.gene))
  check(panels.halves,read('season7/gyre/halves.json'))
  assert.deepEqual(Dual5,panels.halves.players.Dual5)
  return Dual5
}
if(import.meta.main){
  const op=process.argv[2]??'verify'
  assert.ok(['export','verify'].includes(op))
  const model=verified(),dest='models/dual5.json'
  if(op==='export')save(dest,model)
  assert.deepEqual(read(dest),model)
  console.log('Dual 5',digest(model))
}
