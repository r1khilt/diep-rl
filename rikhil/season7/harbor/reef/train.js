import {play,schedule} from './game.js'
import {target,rivals} from '../../weir/fit.js'
import {summarize} from '../../league.js'
import {save} from '../../../season6/common.js'
const pilots={Keep:{keep:true}}
for(const side of [0,1,-1])for(const mix of [0,1])for(const lead of [.4,1])
 pilots['P'+Object.keys(pilots).length]={side,mix,lead}
export function run(pilots,seed,n,enemies,modes){
 const scores={}
 for(const [k,p] of Object.entries(pilots)){
  const rows=Array.from(schedule(seed,n,enemies,modes),q=>play(q,enemies[q.enemy],p))
  scores[k]={...summarize(rows),active:rows.filter(g=>g.changes).length}
  console.error(k,scores[k].w,scores[k].l,scores[k].d,scores[k].active)
 }
 return scores
}
export const best=s=>Object.keys(s).filter(k=>k!=='Keep').sort((a,b)=>s[b].points-s[a].points)
if(import.meta.main){
 const enemies={...target,...rivals(2010100000,2)}
 const first=run(pilots,2010200000,4,enemies,['burst','sampled','far'])
 save('season7/harbor/reef/screen.json',{pilots,first})
 const shortlist=Object.fromEntries(['Keep',...best(first).slice(0,3)].map(k=>[k,pilots[k]]))
 const stages={},routes={}
 for(const [group,modes] of Object.entries({burst:['burst','centerLoss'],half:['sampled','far','half'],uneven:['jitter','uneven','short']})){
  const i=Object.keys(stages).length
  const data=run(shortlist,2010300000+i*10000,6,{...target,...rivals(2010400000,3)},modes)
  stages[group]=data
  const winner=best(data)[0]
  if(data[winner].points>data.Keep.points+.015)routes[group]=shortlist[winner]
 }
 save('season7/harbor/reef/train.json',{stages,routes})
}
