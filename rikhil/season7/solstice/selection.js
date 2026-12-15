// The secondary simulator runs separately. Preserve native and settled
// results on identical starts as paired sensitivity checks.
import {read} from '../../season6/common.js'
import {run,analyze} from '../polar/away.js'
import {Polar} from '../polar/recipe.js'
import {Facets,away} from './recipe.js'
export const test={...away,n:40,seed:1340800000,players:{Polar,Facets}}
if(import.meta.main){
  const name='facets-away'
  const data=process.argv[2]==='report'?read('runs/s7/'+name+'.json'):await run(test,name)
  const report=analyze(data,test)
  for(const mode of ['native','settled']){
    console.log(mode,report[mode].classes)
    for(const [k,v] of Object.entries(report[mode].byEnemy))console.log(k,v.reference.mean,v.candidate.mean,v.delta.mean)
  }
}
