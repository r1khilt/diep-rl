import {read} from '../../season6/common.js'
import {ridge} from './fit.js'
import {correction} from './index.js'
import {actor} from './arena.js'
const mean=a=>a.reduce((s,v)=>s+v,0)/a.length
function estimate(samples,target){
  const abs=samples.map(p=>Math.abs(p.y-(target?Math.min(120,Math.max(-120,correction(target,p.x))):0)))
  return {n:samples.length,mae:mean(abs),within45:mean(abs.map(x=>Number(x<45)))}
}
export function fitAim(input){
  const samples=input.rows.flatMap(r=>r.samples)
  const fold=r=>(r.seed-input.seed)%5===0
  const train=input.rows.filter(r=>!fold(r)).flatMap(r=>r.samples)
  const dev=input.rows.filter(fold).flatMap(r=>r.samples)
  const trials=[20,200,2000,20000].map(lambda=>{
    const target=ridge(train,lambda,r=>[r.y])
    return {lambda,train:estimate(train,target),dev:estimate(dev,target)}
  }).sort((a,b)=>a.dev.mae-b.dev.mae)
  const target=ridge(samples,trials[0].lambda,r=>[r.y])
  return {player:actor({target}),trials,base:{train:estimate(train),dev:estimate(dev)},refit:estimate(samples,target)}
}
if(import.meta.main){
  const input=read(process.argv[2]??'runs/s7/fanselect-target.json')
  const {player,...summary}=fitAim(input)
  if(process.argv[3]==='model')console.log(JSON.stringify(player))
  else console.log(JSON.stringify({seed:input.seed,n:input.n,limit:input.limit,usage:input.usage,...summary,
    rows:input.rows.map(({samples,...r})=>({...r,n:samples.length}))}))
}
