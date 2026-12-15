import assert from 'node:assert/strict'
import {save,read} from '../../season6/common.js'
import {summarize} from '../league.js'
import {interval} from '../stats.js'
import {modes} from '../polar/bench.js'
import {play,schedule} from './game.js'
import {target,rivals} from './fit.js'
export function compare(records){
 const [a,b]=Object.values(records)
 const groups={all:()=>true,original:g=>g.enemy==='GunnerTrapper',changed:g=>g.enemy!=='GunnerTrapper',
  novel:g=>['loss','arena','near','physics'].includes(g.condition),
  regular:g=>['center','open','arena','physics','clean'].includes(g.condition),
  sampled:g=>['sampled','near','far','half'].includes(g.condition),
  irregular:g=>['loss','short','burst','uneven','jitter'].includes(g.condition)}
 for(const k of Object.keys(modes))groups['mode-'+k]=g=>g.condition===k
 for(const k of new Set(a.map(g=>g.enemy)))groups['enemy-'+k]=g=>g.enemy===k
 const stats={}
 for(const [k,mask] of Object.entries(groups)){
   const x=a.filter(mask),y=b.filter(mask)
   if(!x.length)continue
   const grid=Array.from({length:3},()=>[0,0,0])
   for(let i=0;i<x.length;i++){
     assert.deepEqual([x[i].kind,x[i].at],[y[i].kind,y[i].at])
     if(!y[i].changed)assert.deepEqual([x[i].result,x[i].ticks,x[i].hp],[y[i].result,y[i].ticks,y[i].hp])
     grid[x[i].result+1][y[i].result+1]++
   }
   stats[k]={Haven2:summarize(x),Weir:summarize(y),delta:interval(y,x,4000,1930000000),grid,
     active:y.filter(g=>g.changed>0).length,detected:y.filter(g=>g.kind==='Gunner').length}
 }
 return stats
}
export function evaluate(p,seed,n,enemies,conditions,label){
 const records={Haven2:[],Weir:[]}
 let mode
 for(const q of schedule(seed,n,enemies,conditions)){
   if(mode!==q.condition){mode=q.condition;console.log(mode,records.Weir.length)}
   records.Haven2.push(play(q,enemies[q.enemy],{evade:true,keep:true}))
   records.Weir.push(play(q,enemies[q.enemy],p))
 }
 const games=Object.values(records).flat()
 const usage={jobs:games.length,ticks:games.reduce((s,g)=>s+g.ticks,0)}
 save('runs/s7/weir-'+label+'.json',records)
 const stats=compare(records)
 console.log(usage,stats.all,stats.changed)
 return {seed,n,usage,stats}
}
if(import.meta.main){
 const model=read('season7/weir/selected.json')
 const result=evaluate(model,1936000000,Number(process.argv[2]||8),{...target,...rivals(1935100000,9)},Object.keys(modes),'verify')
 save('season7/weir/verification.json',result)
}
