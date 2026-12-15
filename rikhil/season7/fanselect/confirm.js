import {Worker} from 'node:worker_threads'
import {once} from 'node:events'
import {read} from '../../season6/common.js'
import {opponents,summarize} from '../league.js'
import {interval} from '../stats.js'
import {fixed,rivals,allowed} from './arena.js'
export const sets={
  primary:{seed:1210700000,n:48,enemy:'Squall',mode:'clean'},
  cadence:{seed:1210700000,n:24,enemy:'Squall',mode:'slow'},
  transfer:{seed:1210800000,n:16,enemy:'Spread',mode:'clean'}
}
export const profiles={clean:{},slow:{stride:2,inputTicks:2}}
export const limit=1500
export function schedule({seed,n,enemy,mode}){
  allowed(seed,n)
  return Array.from({length:2*n},(_,i)=>({seed:seed+(i>>1),seat:i%2,enemy,mode,condition:'standard'}))
}
export function report(full){
  const {control,learned}=full
  const stats=Object.fromEntries(Object.entries(full).map(([id,games])=>[id,summarize(games)]))
  const delta=interval(learned,control)
  return {stats,delta,pass:delta.mean>=.1&&delta.lo>0,positive:stats.learned.w>stats.learned.l}
}
if(import.meta.main){
  const {player,selected}=read('season7/fanselect/blend.json')
  const players={control:fixed.alternate,learned:player},bench={Squall:rivals.Squall,Spread:opponents.Spread}
  const workers=Math.min(3,Number(process.env.S4_MAX_WORKERS)||3,Number(process.env.S4_WORKERS)||3)
  const farm=Array.from({length:workers},()=>new Worker(new URL('../transfer/stress-run.js',import.meta.url),
    {workerData:{players,bench,profiles,limit}}))
  const start=performance.now(),usage={workers,jobs:0,ticks:0},results={}
  try{
    for(const [name,spec] of Object.entries(sets)){
      const base=schedule(spec),rows={},records={}
      for(const id of Object.keys(players)){
        const full=[]
        let k=0
        await Promise.all(farm.map(async w=>{
          while(k<base.length){
            const i=k++
            w.postMessage({...base[i],id})
            const [r]=await once(w,'message')
            usage.jobs++;usage.ticks+=r.ticks
            full[i]=r
          }
        }))
        rows[id]=full
        records[id]=full.map(r=>[r.result,r.ticks,Number(r.timeout)])
        console.error(name,id,summarize(full))
      }
      const summary=report(rows)
      results[name]={...spec,...summary,records}
      console.error(name,summary.delta)
    }
  }finally{await Promise.all(farm.map(w=>w.terminate()))}
  usage.ms=performance.now()-start
  console.log(JSON.stringify({selected,profiles,limit,usage,results}))
}
