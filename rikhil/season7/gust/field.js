// A deliberately simple baseline for the learned tactics. Evaluate the
// exact same wrapper through the standard registry and public bench.
import {Windrose,panels as prior} from '../windrose/recipe.js'
import {alternateField} from '../orrery/recipe.js'
import {rivals,focus,extra} from './recipe.js'
import {experiment} from '../polar/experiment.js'
import {modes} from '../polar/bench.js'
const fixed=constant=>({...Windrose,gust:{stride:56,constant}})
export const Align=fixed(1),Lead=fixed(2),Cushion=fixed(7)
const full=Object.keys(modes)
const hard=['burst','jitter','uneven','loss','short']
const pair={Windrose,Align}
const targets=rivals([...focus,...extra],1738900000,2)
const panel=(seed,n,bench,players=pair,conditions=hard)=>({seed,n,bench,players,conditions,limit:1500})
export const fields={
  probe:panel(1731000000,1,rivals(['Triplet','Gunner','Auto5'],1738800000),{...pair,Lead,Cushion},['center','burst']),
  fresh:panel(1731100000,10,prior.short.bench,pair,full),
  alt:panel(1731200000,8,alternateField),
  controls:panel(1731300000,6,targets,{...pair,Lead,Cushion}),
  mirrors:panel(1731400000,12,prior.mirror.bench)
}
if(import.meta.main)await experiment('gust',fields)
