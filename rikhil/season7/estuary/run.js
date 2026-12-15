import {match,modes} from '../polar/bench.js'
import {read,save} from '../../season6/common.js'
import {existsSync} from 'node:fs'
import {dev,initial,hashes} from './field.js'
import assert from 'node:assert/strict'
export const file=k=>'season7/estuary/'+k+'.json'
export const load=k=>read(file(k))
export function schedule({seed,conditions,n,players,bench,symmetric}){
 const jobs=[]
 for(const condition of conditions)for(const [j,enemy] of Object.keys(bench).entries())
 for(let i=0;i<n;i++,seed++)for(const seat of [0,1]){
  const ids=Object.keys(players).filter((_,k)=>!symmetric||k<j)
  if(ids.length)jobs.push({seed,seat,condition,enemy,ids})
 }
 assert.ok(Number.isSafeInteger(seed)&&seed<=2080000000&&jobs.length&&jobs[0].seed>=2070000000)
 return jobs
}
export function spec(players,bench,seed,conditions,n,symmetric=false){
 if(symmetric)assert.deepEqual(players,bench)
 assert.ok(conditions.every(k=>Object.hasOwn(modes,k))&&Number.isInteger(n)&&n>0&&seed>=2070000000)
 return {players:hashes(players),bench:hashes(bench),seed,conditions,n,symmetric,limit:1500}
}
export function run(name,players,bench,seed,conditions,n,symmetric=false){
 const config=spec(players,bench,seed,conditions,n,symmetric)
 const env={players,bench,limit:config.limit},usage={jobs:0,ticks:0,ms:0}
 const start=performance.now(),records=[]
 for(const q of schedule(config)){
  if(existsSync('runs/s7/STOP'))throw Error('Stopped')
  const row=[]
  for(const id of q.ids){
   const g=match(env,q,id)
   row.push(g);usage.jobs++;usage.ticks+=g[1]
  }
  records.push(row)
  usage.ms=Math.round(performance.now()-start)
  if(records.length%40===0)console.log(name,usage)
 }
 const packet={config,usage,records}
 save(file(name),packet);console.log(name,usage)
 return packet
}
export const first=[initial,initial,2070010000,dev,1,true]
if(import.meta.main)run('first',...first)
