import {evaluate,arms} from './run.js'
import {roster} from '../equinox/recipe.js'
import {save} from '../../season6/common.js'
import {summarize} from '../league.js'
import {rng} from '../../sim/engine.js'
import assert from 'node:assert/strict'
const base=arms.Strafe
export function candidates(n){
 const r=rng(1540123456),pick=a=>a[Math.floor(r()*a.length)]
 const players={Keep:arms.Keep,Strafe:base}
 for(let i=0;i<n;i++){
   const period=pick([24,32,40,48,56,62,72,90,110])
   const q={...base,period,on:Math.round(period*pick([.25,.5,.75,1])),delay:pick([0,0,45,120,300,600]),
    gap:pick([240,300,350,390,420,470]),slide:pick([.8,1.2,1.6,2.2]),inertia:pick([.25,.5,.8,1.1,1.5]),
    seek:pick([0,0,16,42,95]),flip:pick([true,true,false])}
   players['T'+i]=q
 }
 return players
}
export function rank(records){
 return Object.entries(records).map(([name,rows])=>{
  const stats=summarize(rows)
  const fitness=rows.reduce((s,g)=>s+g.result+.16*(g.result===1?1-g.ticks/1500:0)+.07*(g.hp[0]/178-g.hp[1]/138),0)/rows.length
  return {name,fitness,...stats}
 }).sort((a,b)=>b.fitness-a.fitness)
}
if(import.meta.main){
 const scale=Number(process.argv[2]||1),width=Number(process.argv[3]||24)
 assert.ok([scale,width].every(Number.isSafeInteger)&&scale>=1&&scale<=256&&width>=6&&width<=256)
 const winners={},report={}
 const all=candidates(width)
 for(const [id,k] of ['Triplet','Twin'].entries()){
   let players=all
   const prior={}
   report[k]=[]
   for(const [idx,n,count] of [[0,6,6],[1,16,2],[2,42,1]]){
     const seed=1541000000+1000000*id+idx*100000
     const records=evaluate(players,k,roster[k],seed,n*scale,['standard','physics'])
     save('runs/s7/turnstile-'+k+'-'+idx+'.json',records)
     for(const name in players)prior[name]=(prior[name]??[]).concat(records[name])
     const ranking=rank(Object.fromEntries(Object.keys(players).map(name=>[name,prior[name]])))
     const keep=ranking.filter(x=>x.name!=='Keep').slice(0,count).map(x=>x.name)
     report[k].push({seed,n:n*scale,stage:rank(records),ranking})
     players=Object.fromEntries(['Keep',...keep].map(name=>[name,all[name]]))
     console.log('survive',k,keep)
     winners[k]=all[keep[0]]
   }
 }
 save('season7/turnstile/local.json',winners)
 save('season7/turnstile/training.json',{scale,width,report})
}
