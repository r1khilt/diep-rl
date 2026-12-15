import {pool,panel,compact,stats,log} from './pool.js'
import {controls} from './roster.js'
import {read} from '../../season6/common.js'
export const start=1290700000,n=6,limit=1500
export const choices={Maple:null,Corral:{},Half:{start:750},Long:{start:1030},Swap:{start:465,length:260},
 Healthy:{start:540,minimum:.65},Pulse:{start:320,length:155}}
export function switcher(window){
  if(!window)return controls.Maple
  const q=read('season7/corral/local.json')
  return {...q,corral:{...q.corral,window}}
}
export const rate=q=>(q.w-.6*q.l)/q.games+.04*(q.dealt-q.taken)/178
if(import.meta.main){
  const jobs=panel(start,n,['third'],['Northstar'],limit)
  await pool(async(play,usage)=>{
    const results={}
    for(const [id,config] of Object.entries(choices)){
      const games=await play(switcher(config),jobs)
      const q=stats(games)
      log(id,q)
      results[id]={...q,value:rate(q),records:compact(games)}
    }
    const selected=Object.keys(choices).slice(2).sort((a,b)=>results[b].value-results[a].value)[0]
    console.log(JSON.stringify({seed:start,n,limit,usage,choices,results,selected}))
  })
}
