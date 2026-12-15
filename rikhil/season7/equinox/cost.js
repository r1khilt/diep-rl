import {save} from '../../season6/common.js'
import {streams,measure} from '../polar/cost.js'
import {Solstice,Halo,Trap,Equinox,targets,roster} from './recipe.js'

if(import.meta.main){
  const clips=streams([...targets,'Sprayer','Booster','AutoGunner','Factory'],1343900000,roster,Solstice)
  const cost=measure(clips,{Solstice,Halo,Trap,Equinox},8)
  save('season7/equinox/cost.json',cost)
  console.log(cost.frames,cost.results)
}
