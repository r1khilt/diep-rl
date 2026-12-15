// Matched camera streams for full controller costs. A second benchmark
// isolates the ensemble call from tracking and simulation.
import assert from 'node:assert/strict'
import {save} from '../../season6/common.js'
import {createAgent} from '../../season4/agents.js'
import {digest} from '../matched.js'
import {streams,measure} from '../polar/cost.js'
import {entireField} from '../sextant/panel.js'
import {Windrose} from '../windrose/recipe.js'
import {createGust,predictor} from './index.js'
import {candidates} from './study.js'

const names=['Triplet','Twin','Tank','Auto5','PentaShot','Streamliner','Gunner','Annihilator','Factory','Smasher']
export function actions(rows,arms,rounds=9,repeats=48){
  const inputs=rows.map(({side,frames})=>{
    const history=[]
    const act=createGust({stride:56},side,createAgent(Windrose,side),x=>{history.push(x);return 1})
    for(const f of frames)act(f)
    return history
  }).filter(xs=>xs.length)
  const choices=inputs.flat().length
  assert.ok(choices>0)
  const ids=Object.keys(arms).filter(id=>arms[id].nets),costs={}
  for(let r=-1;r<rounds;r++)for(let i=0;i<ids.length;i++){
    const id=ids[(i+r+ids.length)%ids.length]
    const calls=Array.from({length:repeats},()=>inputs.map(()=>predictor(arms[id])))
    const prior=process.cpuUsage()
    let sum=0
    for(const row of calls)for(const [j,xs] of inputs.entries())for(const x of xs)sum+=row[j](x)
    const {user,system}=process.cpuUsage(prior)
    const q=costs[id]??={cpu:[],sum}
    assert.equal(q.sum,sum)
    if(r>=0)q.cpu.push((user+system)/(repeats*choices))
  }
  for(const q of Object.values(costs))q.medianCPU=q.cpu.toSorted((a,b)=>a-b)[rounds>>1]
  return {choices,sequences:inputs.length,hash:digest(inputs),costs,rounds,repeats,
    units:'microseconds per ensemble decision'}
}
export function timed(){
  const rows=streams(names,1725800000,entireField,Windrose)
  const c=candidates('train')
  const actors={Windrose}
  for(const [id,gust] of Object.entries(c))actors[id]={...Windrose,gust}
  const full=measure(rows,actors,7)
  const decisions=actions(rows,c)
  return {full,decisions,models:digest(c)}
}
if(import.meta.main){
  const result=timed(),{full,decisions}=result
  console.log(full.frames,decisions.choices,decisions.sequences)
  for(const [id,r] of Object.entries(full.results))
    console.log(id,r.medianCPU,r.p99,decisions.costs[id]?.medianCPU)
  save('season7/gust/cost.json',result)
}
