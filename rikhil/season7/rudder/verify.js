import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {interval} from '../stats.js'
import {summarize} from '../league.js'
import {modes} from '../polar/bench.js'
import {roster} from '../equinox/recipe.js'
import {reference,play,schedule} from './game.js'
import {variants} from './fit.js'
import {arms} from './search.js'
export function summarizePairs(records){
 const [a,b]=Object.values(records)
 const masks={all:()=>true,original:g=>g.enemy==='Triplet',held:g=>g.enemy!=='Triplet',
   novel:g=>['arena','clean','far','loss','jitter'].includes(g.condition),
   regular:g=>['center','open','arena','physics','clean'].includes(g.condition),
   sampled:g=>['sampled','near','far','half'].includes(g.condition),
   irregular:g=>['loss','short','burst','uneven','jitter'].includes(g.condition)}
 for(const k of Object.keys(modes))masks['mode-'+k]=g=>g.condition===k
 for(const k of new Set(a.map(g=>g.enemy)))masks['enemy-'+k]=g=>g.enemy===k
 const stats={}
 for(const [k,mask] of Object.entries(masks)){
   const x=a.filter(mask),y=b.filter(mask)
   if(!x.length)continue
   const grid=Array.from({length:3},()=>[0,0,0])
   for(const [i,g] of x.entries()){
     assert.equal(y[i].at,g.at)
     assert.equal(y[i].id,g.id)
     if(!y[i].changed)assert.deepEqual(g,y[i])
     grid[g.result+1][y[i].result+1]++
   }
   stats[k]={Windrose:summarize(x),Rudder:summarize(y),delta:interval(y,x,4000,1750000000),grid,
     active:y.filter(g=>g.changed>0).length,detected:y.filter(g=>g.id).length}
 }
 return stats
}
if(import.meta.main){
 const n=Number(process.argv[2]||8)
 const p=read('season7/rudder/local.json')
 const enemies={Triplet:roster.Triplet,...variants(1755000000,7)}
 const records={Windrose:[],Rudder:[]}
 let mode
 for(const q of schedule(1756000000,n,enemies,Object.keys(modes))){
   if(mode!==q.condition){mode=q.condition;console.log(mode,records.Rudder.length)}
   records.Windrose.push(play(q,enemies[q.enemy],arms.Keep))
   records.Rudder.push(play(q,enemies[q.enemy],p))
 }
 const stats=summarizePairs(records)
 const games=Object.values(records).flat()
 const usage={jobs:games.length,ticks:games.reduce((s,g)=>s+g.ticks,0)}
 save('runs/s7/rudder-verify.json',records)
 save('season7/rudder/verification.json',{n,usage,stats})
 console.log(usage,stats.all,stats.held,stats.novel)
}
