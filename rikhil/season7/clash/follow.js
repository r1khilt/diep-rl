// Only completed primary panels on the original 100 starting layouts.
import {read,save} from '../../season6/common.js'
import {panel,Helm} from './recipe.js'
import {Beacon} from '../beacon/recipe.js'
import {Northstar,Aurora,Intercept} from '../north/recipe.js'

import {Polar} from '../polar/recipe.js'
import {Solstice,Facets} from '../solstice/recipe.js'

export const Harbor=read('season7/harbor/local.json')
export const Apex={...Harbor,ripple:Helm.ripple}
export const follow={apex:{Harbor,Apex},beacon:{Beacon},intercept:{Intercept},northstar:{Northstar},aurora:{Aurora},polar:{Polar},solstice:{Solstice},facets:{Facets}}
export const later=Object.assign({},...Object.values(follow))
export const comparisons=[['Apex','Harbor'],['Beacon','Tidal'],['Intercept','Tidal'],['Intercept','Beacon'],['Northstar','Intercept'],
  ['Aurora','Northstar'],['Aurora','Intercept'],['Aurora','Tidal'],['Polar','Aurora'],['Solstice','Aurora'],['Facets','Aurora'],['Solstice','Polar'],['Facets','Polar']]
export const samples=[['Aurora','Cover','physics',1],['Aurora','Helm','lag',-1],
  ['Intercept','Helm','standard',1],['Intercept','Cover','physics',-1],['Intercept','Helm','open',0],
  ['Beacon','Helm','standard',1],['Beacon','Cover','physics',-1],['Beacon','Helm','open',0]]
if(import.meta.main){
  for(const [key,players] of Object.entries(follow)){
    save('runs/s7/clash-'+key+'-in.json',panel(players))
    console.log('node season7/cross.js clash-'+key,'runs/s7/clash-'+key+'-in.json 632000000 20 1500')
  }
}
