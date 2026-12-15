import {read,save} from '../../season6/common.js'
import {Adaptive,basic,extra} from './recipe.js'
import {Tidal} from '../clash/tidal.js'
import {panel,rivals} from '../clash/recipe.js'
import assert from 'node:assert/strict'

const {guard}=Tidal
const {resync,...original}=Adaptive.guard
assert.deepEqual(original,guard)
export const Tempest={...Tidal,guard:{...guard,resync}}
export const Quay=read('season7/quay/balanced.json')
const {clean,view,input,fixed,combined}=read('season7/transfer/stress-panel.json').profiles
const {Helm,Cover,Gale,Formation,Maple,Snare,Orbit,Sail,Rocketeer}=rivals
export const stress={seed:959700000,count:16,limit:1500,conditions:['standard','danny'],
  profiles:{clean,view,input,fixed,combined,sampled:{inputTicks:2,stride:2}},
  players:{Tidal,Tempest},bench:{Helm,Cover,Formation,Quay,Maple,Orbit,Snare,Rocketeer,
    Gale,Sail,Slide:extra.Slide,Drift:basic.Drift}}
export const challenge=panel({Tempest})
if(import.meta.main){
  save('models/tempest.json',Tempest)
  save('runs/s7/clash-tempest-in.json',challenge)
  save('runs/s7/transfer7-tempest-in.json',stress)
}
