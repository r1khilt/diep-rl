import {read} from '../../season6/common.js'
import {experiment} from '../polar/experiment.js'
import {modes} from '../polar/bench.js'
import {opponents,conditions} from '../sextant/recipe.js'
import {Orrery,withScale} from '../capstan/recipe.js'
export function plugged(id){
  const {actor}=read('season7/halyard/'+id+'.json')
  return {...Orrery,sextant:{...actor,requireNarrow:'offset'}}
}
export const Depth=plugged('depth')
export const GRU=withScale(Orrery)
const compare={GRU,Skip:plugged('skip'),Uniform:plugged('uniform'),Depth}
const probe=(seed,bench,players,conditions,n)=>({seed,bench,players,conditions,n,limit:1500})
export const panels={
  smoke:probe(1680010000,opponents(1,false,71),compare,['center','burst'],1),
  main:probe(1680100000,opponents(4,false,72),compare,conditions,10),
  shift:probe(1680200000,opponents(5,false,80),compare,
    Object.keys(modes).filter(k=>!conditions.includes(k)),12),
  repeat:probe(1680300000,opponents(6,false,90),{Orrery,GRU,Depth},Object.keys(modes),10)
}
if(import.meta.main)await experiment('halyard',panels)
