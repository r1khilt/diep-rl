import {save} from '../../season6/common.js'
import {measure,streams} from '../polar/cost.js'
import {Haven2} from '../sirocco/recipe.js'
import {Rapid5,Rapid7} from './speed.js'
import {entireField} from '../sextant/panel.js'
import {School} from '../school/independent.js'

export function measureChallenger(){
  const {Twin,Triplet,Predator,PentaShot}=entireField
  const bench={Twin,Triplet,PentaShot,Predator,School,Haven2}
  const footage=streams(Object.keys(bench),2003980000,bench,Haven2)
  return measure(footage,{Haven2,Rapid5,Rapid7},5)
}
if(import.meta.main){
  const cost=measureChallenger()
  save('season7/sundial/cost.json',cost)
  console.log(cost.frames,Object.entries(cost.results).map(([k,v])=>[k,v.medianCPU,v.p95]))
}
