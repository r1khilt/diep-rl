import {read} from '../../season6/common.js'
import {experiment} from '../polar/experiment.js'
import {modes} from '../polar/bench.js'
import {conditions} from '../sextant/recipe.js'
import {entireField} from '../sextant/panel.js'
import {rivals,alternateField} from '../orrery/recipe.js'
import {Capstan,Orrery,withScale} from '../capstan/recipe.js'
import {trellis,targets} from '../trellis/recipe.js'

const starling=read('season7/starling/pilot.json').model
const prismarc=read('season7/prismarc/local.json')
export const Windrose={...Capstan,trellis,starling,prismarc}
export const Renewal=withScale(Windrose)
export const corrected=[...targets,'TriTrapper','MegaTrapper','Hunter','Predator','Booster','TriAngle','Triplet','Twin']
const changed=seed=>rivals(corrected,seed,3)
const all=Object.keys(modes)
const panel=(seed,n,bench,players,conditions=all)=>({seed,n,bench,players,conditions,limit:1500})
const pair={Orrery,Windrose}
export const panels={
  smoke:panel(1710010000,1,rivals(corrected,1718000000),pair,['center','half','burst']),
  short:panel(1710100000,4,entireField,pair,conditions),
  full:panel(1710200000,12,entireField,pair),
  variants:panel(1710300000,9,changed(1718100000),pair),
  novel:panel(1710400000,10,alternateField,pair),
  mixed:panel(1710500000,8,entireField,{Orrery,Windrose,Renewal},all),
  mirror:panel(1710600000,12,{
    Orrery,Equinox:read('models/equinox.json'),Sextant:read('models/sextantgru.json'),
    Orbitals:prismarc.experts.Orbit,Solstice:read('models/solstice.json'),
    Aurora:read('models/aurora.json'),Facets:read('models/facets.json'),
    Intercept:read('season7/intercept/local.json'),Squall:read('models/squall.json')
  },pair)
}
if(import.meta.main)await experiment('windrose',panels)
