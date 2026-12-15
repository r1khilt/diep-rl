import {save} from '../../season6/common.js'
import {measure,streams} from '../polar/cost.js'
import {config} from './plan.js'
import {load} from './fit.js'
import {actor} from './score.js'

export function cost(stage='small'){
  const {models}=load(stage)
  const {players:{Vortex},bench}=config('newactors',0)
  const data=streams(Object.keys(bench),1797780000,bench,Vortex,['center','clean','arena','burst','half'])
  const pilots=Object.fromEntries(['Keep','Screen','Flat','Mean','Attention','Memory','Towline'].map(k=>[k,actor(k,Vortex,models)]))
  return measure(data,pilots,7)
}
if(import.meta.main){
  const stage=process.argv[2]??'small',q=cost(stage)
  save('season7/towline/cost-'+stage+'.json',q)
  console.log(q.frames,Object.fromEntries(Object.entries(q.results).map(([k,v])=>[k,v.medianCPU])))
}
