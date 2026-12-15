// Bounded offline playtests. No training, worker pool or network access.
import assert from 'node:assert/strict'
import {setTimeout as pause} from 'node:timers/promises'
import {read,save} from '../../season6/common.js'
import {build} from '../builds.js'
import {digest} from '../matched.js'
import {check,match,plan} from '../polar/bench.js'
import {estimate} from '../polar/score.js'
import {playable} from './playable.js'

const Corvus=playable('Corvus',read)
const players={Juno:Corvus.pilot,Corvus}
const Tempo={...read('models/tempo.json'),build:build(14)}
const regular=['center','arena','open']
export async function panel(key){
  const design=(seed,n,bench,conditions=regular)=>({seed,n,bench,conditions,players,limit:1500})
  if(key==='tempo')return design(2089980000,32,{Tempo})
  if(key==='league'){
    const {league}=await import('../zenith/recipe.js')
    assert.equal(Object.keys(league).length,48)
    return design(2089981000,2,league,['arena'])
  }
  if(key==='variants'){
    const {rivals}=await import('../gust/recipe.js')
    return design(2089982000,3,rivals(['PentaShot'],2089983000,8))
  }
  if(key==='timing')return design(2089984000,8,{Tempo},['physics','clean','near','jitter'])
  if(key==='legacy'){
    const ids=['Inside','Corner','Pivot','Trap','Fusion','Press','Rally','Hunt','Commit','TempoBase']
    const bench=Object.fromEntries(ids.map(id=>{
      const file=id==='TempoBase'?'tempo-base':id.toLowerCase()
      return [id,{...read('models/'+file+'.json'),build:build(14)}]
    }))
    return design(2089985000,3,bench)
  }
  if(key==='classic'){
    const {field}=await import('../strand/study.js')
    assert.equal(new Set(Object.values(field).map(w=>w.build.tank)).size,48)
    return design(2089986000,2,field,['arena'])
  }
  throw Error('Unknown Corvus panel')
}
async function evaluate(spec){
  const begin=performance.now(),usage={jobs:0,ticks:0,workers:1,ms:0}
  const records={Juno:[],Corvus:[]}
  for(const task of plan(spec)){
    for(const id of Object.keys(players)){
      const row=match(spec,task,id)
      records[id].push(row)
      usage.jobs++
      usage.ticks+=row[1]
    }
    if(usage.jobs%24===0)await pause(250)
  }
  usage.ms=Math.round(performance.now()-begin)
  return {hash:digest(spec),done:true,usage,records}
}
export function report(spec,data){
  const {Juno,Corvus}=check(spec,data)
  const stats=(a,b)=>estimate(a,b,false,spec.seed)
  const compare=(a,b)=>({Juno:stats(b),Corvus:stats(a),gain:stats(a,b)})
  const all=compare(Corvus,Juno)
  const modes=Object.fromEntries(spec.conditions.map(k=>{
    const isMode=g=>g.condition===k
    return [k,compare(Corvus.filter(isMode),Juno.filter(isMode))]
  }))
  return {usage:data.usage,all,modes}
}

if(import.meta.main){
  const [op,...keys]=process.argv.slice(2)
  assert.ok(['play','report'].includes(op)&&keys.length,'Choose play or report, then panel names')
  for(const key of keys){
    const spec=await panel(key),path='season7/corvus/'+key+'.json'
    const data=op==='play'?await evaluate(spec):read(path)
    const result=report(spec,data)
    if(op==='play')save(path,data)
    console.log(key,JSON.stringify(result))
  }
}
