import {match,modes} from '../../polar/bench.js'
import {save} from '../../../season6/common.js'
import {existsSync} from 'node:fs'
import {path,hashes,screen} from './recipe.js'
import assert from 'node:assert/strict'
export function spec({actors,bench,seed,modes:conditions,n}){
 assert.ok(Number.isInteger(seed)&&seed>=2143000000&&Number.isInteger(n)&&n>0)
 assert.ok(seed+n*conditions.length*Object.keys(bench).length<=2143500000)
 assert.ok(conditions.length&&conditions.every(k=>Object.hasOwn(modes,k)))
 return {players:hashes(actors),bench:hashes(bench),seed,conditions,n,limit:1500}
}
export function schedule({seed,conditions,n,bench}){
 const slots=[]
 for(const condition of conditions)for(const enemy of Object.keys(bench))for(let i=0;i<n;i++,seed++)
  for(const seat of [0,1])slots.push({seed,condition,enemy,seat})
 return slots
}
export function run(name,c){
 const config=spec(c),slots=schedule(config),env={players:c.actors,bench:c.bench,limit:1500}
 const usage={jobs:0,ticks:0,ms:0},start=performance.now(),rows=[]
 for(const q of slots){
  if(existsSync('runs/s7/STOP'))throw Error('Stopped')
  const row=[]
  for(const k of Object.keys(c.actors)){
   const g=match(env,q,k)
   row.push(g);usage.jobs++;usage.ticks+=g[1]
  }
  rows.push(row)
  usage.ms=Math.round(performance.now()-start)
  if(usage.jobs%288===0)console.log(name,usage,Object.keys(c.actors).map((_,i)=>rows.reduce((a,r)=>a+(r[i][0]+1)/2,0)))
 }
 const packet={config,rows,usage}
 save(path(name),packet);console.log(name,usage)
 return packet
}
if(import.meta.main)run('screen',screen)
