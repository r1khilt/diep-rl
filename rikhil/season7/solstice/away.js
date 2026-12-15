import {read} from '../../season6/common.js'
import {run,analyze} from '../polar/away.js'
import {away} from './recipe.js'
const q=process.argv[2]==='report'?read('runs/s7/solstice-away.json'):await run(away,'solstice-away')
const result=analyze(q,away)
for(const id of ['native','settled']){
  console.log(id,result[id].classes)
  for(const [name,v] of Object.entries(result[id].byEnemy))console.log(name,v.reference.mean,v.candidate.mean,v.delta.mean)
}
