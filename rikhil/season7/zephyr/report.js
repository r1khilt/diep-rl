import {read} from '../../season6/common.js'
import {paired,brief} from '../polar/paired.js'
import {panels} from './recipe.js'

// Do not mix the nine mirrors with the 48-class roster. Summarize each
// panel as its own paired experiment, with the same reference in all arms.
export function report(k,data=read('season7/zephyr/'+k+'.json')){
  const spec=panels[k]
  if(!spec)throw Error('Unknown panel')
  const arms=Object.keys(spec.players).filter(id=>id!=='Windrose')
  return Object.fromEntries(arms.map(id=>[id,paired(spec,data,id,'Windrose',false)]))
}
if(import.meta.main){
  let keys=process.argv.slice(2)
  if(!keys.length)keys=Object.keys(panels)
  for(const k of keys){
    console.log(k)
    for(const record of Object.values(report(k)))brief(record)
  }
}
