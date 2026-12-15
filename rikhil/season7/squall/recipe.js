// Paired timing stress on identical layouts. All choices fixed before scoring.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {Tempest,stress} from '../resync/model.js'
import {Tidal} from '../clash/tidal.js'
import {rivals,panel} from '../clash/recipe.js'
import {profile} from '../transfer/stress.js'

const compose=path=>{
  const {lee,...base}=read(path)
  assert.deepEqual(base,Tidal)
  return {...Tempest,lee}
}
export const Still=compose('season7/lee/local.json')
export const Squall=compose('season7/lee/noisy/candidate.json')
export const players={Tidal,Tempest,Still,Squall}
const {Stone,Heavy,Falcon}=read('season7/recipes/elite.json').bench
const {Helm,Cover,Formation,Gale,Maple,Orbit,Snare,Rocketeer,Atlas,Ram}=rivals
const {Quay,Slide,Drift}=stress.bench
export const bench={Helm,Cover,Formation,Quay,Gale,Slide,Drift,Maple,Atlas,Falcon,Orbit,Stone,Heavy,Snare,Rocketeer,Ram}
const {clean,view,input,fixed,combined,jitter,loss}=read('season7/transfer/stress-panel.json').profiles
export const profiles={fixed,combined,clean,view,input,short:{viewTicks:1,inputTicks:1,jitterTicks:1},
  sampled:{inputTicks:2,stride:2},jitter,loss,uneven:{inputTicks:3,viewTicks:1,jitterTicks:1,drop:.08,burst:2}}
export const modes=Object.keys(profiles)
export const tag=mode=>'transfer7-squall-'+mode
export function recipe(mode){
  assert.ok(modes.includes(mode))
  return {seed:959800000,count:48,limit:1500,conditions:['standard','danny'],
    profiles:{[mode]:profile(profiles[mode])},players,bench}
}
if(import.meta.main){
  save('models/squall.json',Squall)
  save('runs/s7/clash-squall-in.json',panel({Squall}))
  for(const mode of modes)save('runs/s7/'+tag(mode)+'-in.json',recipe(mode))
}
