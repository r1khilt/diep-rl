import {duel} from './duel.js'
import {setTimeout as sleep} from 'node:timers/promises'
import {performance} from 'node:perf_hooks'
import {read,save,count} from './common.js'
export const tempo=read('models/tempo.json'),trap=read('models/trap.json')
export async function quiet(jobs,progress=()=>{}){
 const rows=[]
 for(const job of jobs){
  const start=performance.now()
  const game=duel(job)
  rows.push(game)
  if(rows.length%4===0||rows.length===jobs.length)progress(rows)
  await sleep(Math.max(120,(performance.now()-start)*1.1))
 }
 return rows
}
export function stats(rows){
 const sums=rows.reduce((s,r)=>s.map((x,i)=>x+r.hurt[i]),[0,0])
 return {...count(rows),taken:sums[0]/rows.length,dealt:sums[1]/rows.length}
}
