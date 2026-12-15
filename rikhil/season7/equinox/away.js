import {read,save} from '../../season6/common.js'
import {pair,path} from './recipe.js'
import {run,analyze} from '../polar/away.js'
export const evaluate=output=>analyze(output,pair)
if(import.meta.main){
  const data=process.argv[2]==='run'?await run(pair,'equinox-away'):read(path('away')+'.json')
  const reports=evaluate(data)
  for(const key of ['native','settled']){
    console.log(key,reports[key].classes)
    for(const [k,v] of Object.entries(reports[key].byEnemy))console.log(k,v.delta.mean)
  }
  save('season7/equinox/away.json',data)
}
