// Reuse the existing sampled and burst profiles in shape-rich primary games.
import {read} from '../../season6/common.js'
import {pool,schedule} from '../formation/matches.js'
import {summarize} from '../league.js'
import {interval} from '../stats.js'

const check=process.argv[2]==='steady'
const seed=check?928100000:928000000,n=check?16:8,modes=['sampled','burst']
const field={Formation:read('season7/formation/local.json'),Citadel:read('season7/citadel/local.json')}
const pilots=[read('models/summit.json'),read('season7/harbor/local.json')]
if(check)pilots.push(read('season7/harbor/steady.json'))
const tasks=schedule(seed,n,Object.keys(field),modes,1500)
await pool(field,modes,async(play,usage)=>{
  const [base,candidate,steady]=await play(pilots,tasks)
  const summary={}
  for(const mode of modes){
    const [left,right]=[candidate,base].map(r=>r.filter(g=>g.condition===mode))
    summary[mode]={candidate:summarize(left),base:summarize(right),delta:interval(left,right)}
  }
  if(steady)for(const mode of modes){
    const [left,right]=[steady,base].map(r=>r.filter(g=>g.condition===mode))
    const changed=left.filter((r,i)=>r.result!==right[i].result||r.ticks!==right[i].ticks)
    summary[mode].steady={...summarize(left),delta:interval(left,right),changed:changed.length}
  }
  console.log(JSON.stringify({seed,n,modes,field:Object.keys(field),summary,ticks:usage.ticks,jobs:usage.jobs,
    outcomes:{Summit:base.map(r=>r.result),Harbor:candidate.map(r=>r.result),Steady:steady?.map(r=>r.result)}}))
})
