// Post-hoc summary only. Preserve each panel and condition as a stratum.
import {read} from '../../season6/common.js'
import {path} from './game.js'
import {stats} from './run.js'
export function pooled(ids){
 const rows=ids.flatMap(id=>read(path(id)).rows.map(({job,results})=>({job:{...job,condition:id+'-'+job.condition},results})))
 return {Vortex:stats(rows,'Vortex'),Selected:stats(rows,'Selected')}
}
if(import.meta.main){
 console.log(JSON.stringify(pooled(['ordinary','repeat'])))
 console.log(JSON.stringify(pooled(['hidden','fresh'])))
}
