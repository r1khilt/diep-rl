import assert from 'node:assert/strict'
import {withPool} from '../../season4/pool.js'
import {save} from '../../season6/common.js'
import {rng} from '../../sim/engine.js'
import {job,summarize,hp} from '../league.js'
import {mutate} from '../wild/shards.js'
import {familyOf} from '../wild/field.js'
import {wild,train,modes} from './screen.js'
export const original=wild[39]
export function schedule(seed,n,roster){
 const enemies=Object.keys(roster)
 assert.ok(n>0&&Number.isInteger(n)&&Number.isSafeInteger(seed)&&seed>=1520000000&&seed+4*n*enemies.length<=1530000000)
 return Array.from({length:4*n*enemies.length},(_,i)=>({seed:seed+i,enemy:enemies[i%enemies.length],mode:modes[Math.floor(i/enemies.length)%4]}))
}
export async function playRound(play,players,roster,seed,n){
 const starts=schedule(seed,n,roster),names=Object.keys(players)
 const records=Object.fromEntries(names.map(k=>[k,[]]))
 for(let i=0;i<starts.length;i+=8){
  const jobs=starts.slice(i,i+8).flatMap(t=>[0,1].flatMap(seat=>names.map(k=>job(players[k],roster[t.enemy],t.seed,seat,t.mode))))
  const games=await play(jobs)
  for(const [j,g] of games.entries()){
   const t=starts[i+Math.floor(j/(names.length*2))]
   assert.ok(g.seed===t.seed&&g.condition===t.mode&&g.seat===Math.floor(j/names.length)%2)
   records[names[j%names.length]].push({...g,enemy:t.enemy})
  }
 }
 return records
}
export function objective(gs,w){
 return gs.reduce((v,g)=>v+g.result*(1+.12*(1-g.ticks/1500))+.1*(g.hp[0]/hp(w)-g.hp[1]/178),0)/gs.length
}
export function generation(elites,r,amplitude,width){
 const players=[original,...elites.filter(w=>JSON.stringify(w)!==JSON.stringify(original))]
 while(players.length<width){
   const parent=elites[Math.floor(r()*elites.length)]
   players.push(mutate(parent,familyOf(39),r,amplitude))
 }
 return players
}
if(import.meta.main){
 const scale=Number(process.argv[2]||1),gens=Number(process.argv[3]||12),width=Number(process.argv[4]||14)
 assert.ok([scale,gens,width].every(Number.isInteger)&&scale>0&&scale<=64&&gens>=2&&gens<=128&&width>=6&&width<=128)
 const random=rng(1520100000),archive=[],history=[]
 let elites=[original]
 const usage=await withPool(async (play,u)=>{
   for(let i=0;i<gens;i++){
     const players=generation(elites,random,1.45-i/gens,width)
     const records=await playRound(play,players,train,1520200000+10000*i,scale)
     const rank=players.map((w,j)=>({actor:w,...summarize(records[j]),fitness:objective(records[j],w)})).sort((a,b)=>b.fitness-a.fitness)
     elites=rank.slice(0,4).map(x=>x.actor)
     archive.push(elites[0])
     history.push({champ:rank[0],original:rank.find(x=>x.actor===original)})
     save('runs/s7/outlier-gen-'+i+'.json',{players,records})
     console.log(i,history[i].original.points,rank[0].points,rank[0].sec,u.jobs)
   }
   const players=Array.from(new Set([original,...archive,...elites].map(w=>JSON.stringify(w))),x=>JSON.parse(x))
   const records=await playRound(play,players,train,1522000000,6*scale)
   const ranking=players.map((w,i)=>({i,actor:w,...summarize(records[i]),fitness:objective(records[i],w)})).sort((a,b)=>b.fitness-a.fitness)
   const best=ranking.find(x=>x.i!==0)
   save('runs/s7/outlier-rank.json',{players,records})
   save('season7/outlier/local.json',best.actor)
   save('season7/outlier/training.json',{scale,gens,width,usage:u,history,ranking})
   console.log('selected',best)
 },Number(process.env.S4_WORKERS||2))
 console.log(usage)
}
