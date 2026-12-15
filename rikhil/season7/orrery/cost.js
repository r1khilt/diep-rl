import {save} from '../../season6/common.js'
import {streams,measure} from '../polar/cost.js'
import {Equinox,roster} from '../equinox/recipe.js'
import {Reference} from './recipe.js'
import {Orrery} from './repair.js'
export function timed(){
  const ids=['Spread','Sprayer','Rocketeer','Hybrid','MegaTrapper','TriTrapper',
    'Factory','Predator','AutoGunner','Triplet','Booster','Skimmer']
  const frames=streams(ids,1572200000,{...roster,Spread:Equinox},Equinox)
  return measure(frames,{Equinox,Reference,Orrery},9)
}
if(import.meta.main){
  const data=timed()
  save('season7/orrery/cost.json',data)
  console.log(data.frames,data.results)
}
