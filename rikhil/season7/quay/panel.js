import assert from 'node:assert/strict'
import {createAgent} from '../../season4/agents.js'
import {read} from '../../season6/common.js'
import {summarize} from '../league.js'
import {quay,createQuay} from './index.js'
import {training,Summit,pool,schedule} from '../harbor/arena.js'
export const {Formation,Citadel}=training
export const Helm=read('season7/ripple/helm.json')
export const Ribbon={...Helm,swell:{stable:{aim:1}}}
export const Harbor=read('season7/harbor/strict.json')
export {Summit,pool,schedule}
export const gear=[
  [5,7,7,7,7,0,0,0],[1,7,7,7,7,2,2,0],[7,7,7,7,5,0,0,0],
  [7,5,7,7,7,0,0,0],[4,7,7,7,7,0,1,0],[0,7,7,7,7,0,5,0],
  [5,7,7,7,5,0,2,0],[7,7,7,7,3,0,2,0]
]
export function verify(){
  const probe=quay()
  const actor=createAgent(probe,3000),reference=createQuay(probe,3000)
  const frame={alive:true,tick:0,healthFraction:1,gridX:100,gridY:100,
    entities:[{color:15,sides:1,radius:31,x:352,y:-30},{color:2,sides:1,radius:16,x:67,y:-5}]}
  assert.deepEqual(actor(frame),reference(frame),'Quay registry mismatch')
}

// Small matched development panels. Jobs use identical placements and both
// seats for every candidate. Tuning scripts only vary the candidate list.
export async function preview({pilots,modes,seed,n,opponent={Helm},includePlayer=true}){
  verify()
  return pool(async(play,usage)=>{
    const jobs=schedule(opponent,modes,seed,n)
    const results={}
    for(const [name,player] of Object.entries(pilots)){
      const {rows}=await play({rows:player},jobs)
      const stats=summarize(rows),margin=rows.reduce((s,r)=>s+r.hp[0]-r.hp[1],0)/rows.length
      const wins=modes.map(m=>rows.filter(g=>g.condition===m&&g.result===1).length)
      results[name]={...(includePlayer?{player}:{}),stats,wins,margin}
      console.error(name,stats.w,stats.l,stats.d,wins,Math.round(margin))
    }
    return {modes,seed,n,usage,results}
  })
}
