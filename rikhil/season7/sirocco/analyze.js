// Factor bits, in order, enable Compass, Align and Rudder. Main effects
// average four matched differences. Pair effects are differences of
// differences averaged over the remaining factor. Keep seats paired.
import assert from 'node:assert/strict'
import {rng} from '../../sim/engine.js'
import {read} from '../../season6/common.js'
import {check} from '../polar/bench.js'
import {brief,paired} from '../polar/paired.js'
import {arms,panels} from './recipe.js'

const ids=['Windrose','Compass','Align','Forecast','Rudder','Navigation','Tailwind','Sirocco']
assert.deepEqual(Object.keys(arms),ids)
export function effects(points){
  assert.ok(points.length===8&&points.every(Number.isFinite))
  const results={}
  for(let bits=1;bits<=7;bits++){
    const factors=[1,2,4].filter(i=>bits&i)
    const name=factors.map(i=>ids[i]).join(' × ')
    results[name]=points.reduce((sum,v,k)=>sum+factors.reduce((s,i)=>k&i?s:-s,v),0)*2**(factors.length-3)
  }
  return results
}
export function factorial(spec,packet,include=()=>true,reps=4000){
  const games=check(spec,packet)
  assert.deepEqual(Object.keys(games),ids)
  assert.ok(Number.isInteger(reps)&&reps>=40)
  const cells=new Map(),names=Object.keys(effects(ids.map(()=>0)))
  let starts=0
  for(let i=0;i<games.Windrose.length;i+=2){
    const task=games.Windrose[i],key=task.enemy+'/'+task.condition
    assert.equal(!!include(task),!!include(games.Windrose[i+1]))
    if(!include(task))continue
    if(!cells.has(key))cells.set(key,[])
    const scores=ids.map(id=>(2+games[id][i].result+games[id][i+1].result)/4)
    cells.get(key).push(Object.values(effects(scores)))
    starts++
  }
  assert.ok(starts&&starts===spec.n*cells.size)
  const draw=rng(spec.seed)
  const sum=new Float64Array(7),boot=names.map(()=>new Float64Array(reps))
  for(const rows of cells.values())for(const row of rows){
    for(let f=0;f<7;f++)sum[f]+=row[f]
    for(let j=0;j<reps;j++){
      const resample=rows[Math.floor(draw()*rows.length)]
      for(let f=0;f<7;f++)boot[f][j]+=resample[f]
    }
  }
  return Object.fromEntries(names.map((key,f)=>{
    const sorted=boot[f].sort()
    const lo=sorted[Math.floor(.025*reps)],hi=sorted[Math.ceil(.975*reps)-1]
    return [key,{starts,mean:sum[f]/starts,lo:lo/starts,hi:hi/starts}]
  }))
}
export function summary(key,q,base='Windrose'){
  const c=panels[key],players=Object.keys(c.players)
  assert.ok(players.includes(base))
  const all={}
  for(const id of players)if(id!==base)all[id]=paired(c,q,id,base,false)
  const contrast=players.length===8?factorial(c,q):null
  return {all,contrast}
}
if(import.meta.main){
  const [key,base]=process.argv.slice(2)
  const {all,contrast}=summary(key,read('season7/sirocco/'+key+'.json'),base)
  for(const v of Object.values(all))brief(v)
  if(contrast)for(const [name,q] of Object.entries(contrast))
    console.log(name,...[q.mean,q.lo,q.hi].map(v=>(100*v).toFixed(3)))
}
