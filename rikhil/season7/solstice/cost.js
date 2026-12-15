import {save} from '../../season6/common.js'
import {streams,measure} from '../polar/cost.js'
import {Polar} from '../polar/recipe.js'
import {Facets,Solstice} from './recipe.js'
import {Sonar} from '../sonar/panel.js'

if(import.meta.main){
  const result=measure(streams(['Ranger','Octo','Wide','Quay','Intercept','Assassin'],1341200000),{Polar,Solstice,Facets,Sonar})
  save('runs/s7/facets-speed.json',result)
  console.log(result.frames,result.results)
}
