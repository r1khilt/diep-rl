// Same layout-level resampling as the registered primary comparison. Also
// test whether conditioning the predictions on our actions helps directly.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {check} from '../polar/bench.js'
import {interval} from '../stats.js'
import {recipe} from './recipe.js'
import {report} from './report.js'
export function analyze(shards){
  const by={Facets:[],Lodestar:[],Marginal:[]}
  let jobs=0,ticks=0
  assert.equal(shards.length,6)
  for(const [i,q] of shards.entries()){
    const g=check(recipe(i+1),q)
    jobs+=q.usage.jobs
    ticks+=q.usage.ticks
    for(const k of Object.keys(by))by[k].push(...g[k])
  }
  const groups=report(by)
  const action=f=>interval(by.Lodestar.filter(f),by.Marginal.filter(f),2000,1449900010)
  const full=g=>!['half','jitter'].includes(g.condition)
  const conditional=action(full)
  const perOpponent=Object.fromEntries(Object.keys(recipe(1).bench).map(id=>{
    const take=g=>full(g)&&g.enemy===id
    return [id,{action:action(take),vsFacets:interval(by.Lodestar.filter(take),by.Facets.filter(take),2000,1449900010)}]
  }))
  return {jobs,ticks,groups,conditional,perOpponent}
}
if(import.meta.main){
  const path='season7/lodestar/large.json',write=process.argv[2]==='export'
  const shards=write?Array.from({length:6},(_,i)=>read('runs/s7/lodestar-'+(i+1)+'.json')):read(path).shards
  const result=JSON.parse(JSON.stringify(analyze(shards)))
  if(write){
    const {jobs,ticks,groups}=result
    assert.deepEqual({jobs,ticks,groups},read('runs/s7/lodestar-summary.json'))
    save(path,{shards,result})
  }else assert.deepEqual(result,read(path).result)
  console.log(result.groups.full,result.conditional)
  for(const [id,q] of Object.entries(result.perOpponent))console.log(id,q.vsFacets.mean,q.action.mean)
}
