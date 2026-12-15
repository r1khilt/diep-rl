// Only completed primary panels on the original 100 starting layouts.
import {read,save} from '../../season6/common.js'
import {panel,Helm} from './recipe.js'
import {Beacon} from '../beacon/recipe.js'

export const Harbor=read('season7/harbor/local.json')
export const Apex={...Harbor,ripple:Helm.ripple}
export const follow={apex:{Harbor,Apex},beacon:{Beacon}}
export const later=Object.assign({},...Object.values(follow))
export const comparisons=[['Apex','Harbor'],['Beacon','Tidal']]
export const samples=[['Beacon','Helm','standard',1],['Beacon','Cover','physics',-1],['Beacon','Helm','open',0]]
if(import.meta.main){
  for(const [key,players] of Object.entries(follow)){
    save('runs/s7/clash-'+key+'-in.json',panel(players))
    console.log('node season7/cross.js clash-'+key,'runs/s7/clash-'+key+'-in.json 632000000 20 1500')
  }
}
