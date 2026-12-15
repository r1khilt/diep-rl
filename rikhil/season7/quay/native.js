// Optional evaluation. The stock camera-only arena workers above never
// compile the adjacent sibling. This separate study uses the existing
// isolated native spawn adapter with and without the team-bit correction.
import {read} from '../../season6/common.js'
import {pool,schedule} from '../formation/matches.js'
import {interval} from '../stats.js'
import {summarize} from '../league.js'
import {quay} from './index.js'

const seed=929430000,n=6,limit=1500
const field={Ribbon:{...read('season7/ripple/helm.json'),swell:{stable:{aim:1}}}}
const modes=['native','settled','sampled','burst']
const selected=read('season7/quay/local.json')
const variant=options=>quay(selected.build.stats,{...selected.quay,...options})
const basic={Formation:read('season7/formation/local.json'),Quay:selected,Fallback:variant({fallback:true}),
  Four:variant({delay:4,window:1}),Six:variant({delay:6,window:1})}
const roster=process.argv[2]==='balanced'?{
  Formation:basic.Formation,Quay:selected,
  Balanced:read('season7/quay/balanced.json'),Speed:read('season7/quay/balanced-trial.json').best
}:basic
const jobs=schedule(seed,n,Object.keys(field),modes,limit)
for(const job of jobs)if(job.condition==='settled')job.seed-=n
await pool(field,modes,async(play,usage)=>{
  const summary={},outcomes={}
  let ref
  for(const [id,pilot] of Object.entries(roster)){
    const [rows]=await play([pilot],jobs)
    ref??=rows
    outcomes[id]=rows.map(g=>g.result)
    const report=summary[id]={}
    for(const mode of modes){
      const games=a=>a.filter(g=>g.condition===mode)
      report[mode]={...summarize(games(rows)),delta:interval(games(rows),games(ref))}
    }
    console.error(id,modes.map(k=>report[k].points),usage.jobs)
  }
  console.log(JSON.stringify({seed,n,limit,modes,usage,summary,outcomes}))
})
