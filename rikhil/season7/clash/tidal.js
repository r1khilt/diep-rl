// Independent of the broad panel, freeze the cautious Factory response
// under the delayed-camera specialist. Each retains its own recognition.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {Summit} from '../summit/recipe.js'
import {Helm,panel} from './recipe.js'
export const Ribbon=read('season7/swell/ribbon.json')
export const Strict=read('season7/harbor/strict.json')
const {swell,...base}=Ribbon
const {harbor,...pilot}=Strict
assert.deepEqual(base,Helm)
assert.deepEqual(pilot,Summit)
assert.equal(harbor.onTimeOnly,true)
export const Tidal={...Ribbon,harbor}
export const gated={Ribbon,Tidal}
if(import.meta.main){
  save('models/tidal.json',Tidal)
  for(const [id,policy] of Object.entries(gated))
    save('runs/s7/clash-'+id.toLowerCase()+'-in.json',panel({[id]:policy}))
}
