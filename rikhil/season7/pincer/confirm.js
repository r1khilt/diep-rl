import {pool,pairs,policy,summary} from './pool.js'
import {pilots,opponents} from './roster.js'
import {configs} from './choice.js'
import {interval} from '../stats.js'
import {read} from '../../season6/common.js'
export const panels={
  standard:{seed:1250400000,n:48,limit:1500,roster:Object.keys(opponents)},
  arena:{seed:1250500000,n:16,limit:1500,roster:['Tidal']}
}
export const ids=['Quay','Early','Armed']
export function reconstruct(records,jobs){
  if(records.length!==jobs.length)throw Error('Incomplete panel')
  return records.map(([result,ticks,hp0,hp1,band,active],i)=>{
    const job=jobs[i]
    if(![result,ticks,hp0,hp1,band,active].every(Number.isFinite)||ticks>job.limit||ticks<1||
      result!==Number(hp0>0)-Number(hp1>0)||hp0>0&&hp1>0&&ticks!==job.limit||
      band<0||active>ticks||band>active)throw Error('Invalid duel record')
    return {...job,result,ticks,hp:[hp0,hp1],timeout:hp0>0&&hp1>0,band,active}
  })
}
export function compare(full){
  const totals=Object.fromEntries(ids.map(id=>[id,summary(full[id])]))
  const delta={early:interval(full.Early,full.Quay),armed:interval(full.Armed,full.Quay),
    timing:interval(full.Armed,full.Early)}
  return {totals,delta}
}
export function duplicates(results){
  const same={}
  for(const [enemy,entry] of Object.entries(results)){
    if(enemy==='Tidal')continue
    same[enemy]=Object.fromEntries(ids.map(id=>{
      const base=results.Tidal.totals[id].records
      const n=entry.totals[id].records.filter((row,j)=>row.slice(0,4).every((v,i)=>v===base[j][i])).length
      return [id,n]
    }))
  }
  return same
}
if(import.meta.main){
  const models={Quay:pilots.Quay,Early:policy(configs.Early),Armed:read('season7/pincer/armed.json')}
  await pool(async(play,usage)=>{
    const results={}
    for(const [mode,{seed,n,limit,roster}] of Object.entries(panels)){
      results[mode]={}
      for(const enemy of roster){
        const schedule=pairs(seed,n,enemy,mode,limit)
        const full={}
        for(const id of ids){
          const g=full[id]=await play(models[id],schedule)
          const {w,l,d}=summary(g)
          console.error(mode,enemy,id,w,l,d)
        }
        results[mode][enemy]=compare(full)
        console.error(results[mode][enemy].delta)
      }
    }
    const same=duplicates(results.standard)
    console.log(JSON.stringify({panels,usage,results,same}))
  })
}
