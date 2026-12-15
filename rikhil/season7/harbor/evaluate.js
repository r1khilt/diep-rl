import {pool,Summit,schedule,training,held} from './arena.js'
import {summarize} from '../league.js'
import {interval} from '../stats.js'
import {read} from '../../season6/common.js'

export const roster={Formation:training.Formation,Citadel:training.Citadel,
  Forge:held.Forge,Bastion:held.Bastion,Quick:held.Quick,Sprint:held.Sprint,Snow:held.Snow}
export const modes=['open','standard','arena','lag','physics']

export function stats(a,b){
  const same=r=>[r.seed,r.seat,r.condition,r.enemy].join('/')
  const stats={},all={All:r=>true,Factories:r=>r.enemy!=='Snow',
    Recurring:r=>r.enemy==='Formation'||r.enemy==='Citadel',
    Held:r=>['Forge','Bastion','Quick','Sprint'].includes(r.enemy)}
  for(const name of Object.keys(roster))all[name]=r=>r.enemy===name
  for(const mode of modes)all[mode]=r=>r.condition===mode&&r.enemy!=='Snow'
  for(const [label,test] of Object.entries(all)){
    const left=a.filter(test),right=b.filter(test)
    if(!left.length)continue
    const transitions={better:0,worse:0,equal:0}
    left.forEach((r,i)=>{
      if(same(r)!==same(right[i]))throw Error('Mismatched seed order')
      transitions[r.result>right[i].result?'better':r.result<right[i].result?'worse':'equal']++
    })
    stats[label]={candidate:summarize(left),base:summarize(right),...transitions,delta:interval(left,right)}
  }
  return stats
}
if(import.meta.main){
  const [file='season7/harbor/local.json',s='924000000',k='10',list=modes.join(','),rivals=Object.keys(roster).join(',')]=process.argv.slice(2)
  const players={Summit,Harbor:read(file)},seed=+s,n=+k
  const panel=Object.fromEntries(rivals.split(',').map(name=>[name,roster[name]]))
  const conditions=list.split(',')
  const jobs=schedule(panel,conditions,seed,n)
  const records=await pool(async(play,usage)=>{
    const out={Summit:[],Harbor:[]}
    for(const mode of conditions){
      const rows=await play(players,jobs.filter(j=>j.condition===mode))
      for(const k of Object.keys(players))out[k].push(...rows[k])
      console.error(mode,usage.jobs,usage.ticks)
    }
    const summary=stats(out.Harbor,out.Summit)
    return {seed,n,conditions,panel:Object.keys(panel),usage,harbor:players.Harbor.harbor,
      outcomes:Object.fromEntries(Object.entries(out).map(([k,l])=>[k,l.map(g=>g.result)])),summary}
  })
  console.log(JSON.stringify(records))
}
