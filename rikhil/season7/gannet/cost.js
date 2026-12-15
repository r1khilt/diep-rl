// Generate each stream once with the baseline. Replay all candidates on
// the same cameras and rotate timing order after one warm-up pass.
import {save} from '../../season6/common.js'
import {streams,measure} from '../polar/cost.js'
import {entireField} from '../sextant/panel.js'
import {Haven2} from '../sirocco/recipe.js'
import {Rapid5} from '../sundial/speed.js'
import {Dual5} from '../gyre/paired.js'
import {Arc} from '../arc/release.js'
import {Fitted} from '../foil/recipe.js'
import {Pair,Gannet,Neural,Core,Vortex} from './recipe.js'

export const roster={Rapid5,Arc,Pair,Gannet,Neural,Fitted,Dual5,Core,Vortex}
export function time(){
  const {Rocketeer,PentaShot,Triplet}=entireField
  const bench={Rocketeer,PentaShot,Triplet,Haven2,Rapid5}
  const trace=streams(Object.keys(bench),2141200000,bench,Rapid5,['center','open','sampled','near','burst'])
  return measure(trace,roster,7)
}
if(import.meta.main){
  const q=time()
  save('season7/gannet/cost.json',q)
  console.log(q.frames)
  for(const [id,t] of Object.entries(q.results))console.log(id,t.medianCPU,t.p95)
}
