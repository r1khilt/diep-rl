// Apply both large fits to a stronger pilot, without further learning.
// The six Factory opponents are distinct from all earlier Tiller panels.
import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {digest} from '../matched.js'
import {modes} from '../polar/bench.js'
import {experiment} from '../polar/experiment.js'
import {rivals} from '../orrery/recipe.js'
import {entireField} from '../sextant/panel.js'
import {Windrose} from '../windrose/recipe.js'
import {load} from './archive.js'
import {training,unseen} from './recipe.js'

const old=new Set(Object.values({...training,...unseen}).map(digest))
const factory=id=>read('season7/'+id+'/local.json')
export const bench={Kitehawk:factory('kitehawk'),Osprey:factory('osprey'),PincerLate:factory('pincer'),
  ...rivals(['Factory'],1619500000,3,false,entireField)}
for(const w of Object.values(bench)){
  assert.equal(w.build.tank,52)
  assert.ok(!old.has(digest(w)))
}
const first=load('scale'),second=load('repeat')
const attach=fit=>({...Windrose,tiller:fit.policy})
export const players={Windrose,PPO:attach(second.ppo),Group:attach(second.rloo),
  PPOFirst:attach(first.ppo),GroupFirst:attach(first.rloo)}
export const panels={
  transfer:{seed:1616100000,bench,players,n:18,limit:1500,conditions:Object.keys(modes)}
}
if(import.meta.main)await experiment('tiller',panels)
