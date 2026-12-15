import {read,save} from '../../season6/common.js'
import {streams,measure} from '../polar/cost.js'
import {Equinox,roster} from '../equinox/recipe.js'
import {classes} from './recipe.js'
import {panels} from './panel.js'
if(import.meta.main){
  const {players}=panels(read('runs/s7/sextant-pilot-frozen.json')).fresh
  const seq=streams([...classes,'Triplet','Hunter','GunnerTrapper','Factory','Booster'],1513400000,roster,Equinox)
  const cost=measure(seq,players,9)
  save('runs/s7/sextant-cost.json',cost)
  console.log(cost.frames,cost.results)
}
