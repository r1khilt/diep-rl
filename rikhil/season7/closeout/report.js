import assert from 'node:assert/strict'
import {interval} from '../stats.js'
import {read} from '../../season6/common.js'

export function report(data){
 const {seed,n,conditions,enemies,rows,usage,limit,variants}=data
 const slots=[]
 let next=seed
 for(const condition of conditions)for(const enemy of enemies)for(let i=0;i<n;i++,next++)
   for(const seat of [0,1])slots.push({condition:enemy+'/'+condition,enemy,seat,seed:next})
 assert.equal(usage.jobs,slots.length*Object.keys(variants).length)
 assert.deepEqual(Object.keys(variants),Object.keys(rows))
 let ticks=0
 const records={}
 for(const [id,list] of Object.entries(rows)){
   assert.equal(list.length,slots.length)
   records[id]=list.map(([result,t,hp,opp,changes,windows,near,locked],i)=>{
     assert.ok(t>0&&t<=limit&&result===Number(hp>0)-Number(opp>0))
     assert.ok(changes<=windows&&windows<=locked&&near<=locked&&locked<=t)
     ticks+=t
     return {...slots[i],result,changes,hp,opp}
   })
 }
 assert.equal(ticks,usage.ticks)
 const out={}
 const count=g=>[1,0,-1].map(v=>g.filter(r=>r.result===v).length)
 for(const [id,games] of Object.entries(records)){
   const draws=games.filter((r,i)=>records.Baseline[i].result===0)
   const score=interval(games,null,4000,seed)
   const gain=interval(games,records.Baseline,4000,seed)
   const balance=games.reduce((s,r)=>s+r.hp-r.opp,0)/games.length
   const transitions=[1,0,-1].map(v=>count(games.filter((r,i)=>records.Baseline[i].result===v)))
   const drawGain=draws.length?interval(draws,draws.map(r=>({...r,result:0})),4000,seed):null
   const vsShift=records.Shift?interval(games,records.Shift,4000,seed):null
   const wins=rows=>rows.map(q=>({...q,result:q.result===1?1:-1}))
   const winGain=interval(wins(games),wins(records.Baseline),4000,seed)
   out[id]={winGain,drawGain,vsShift,wdl:count(games),score:score.mean,gain,draws:count(draws),transitions,balance}
 }
 return out
}
if(import.meta.main)for(const name of process.argv.slice(2)){
 const data=read('season7/closeout/'+name+'.json')
 console.log(name,data.usage)
 for(const [k,r] of Object.entries(report(data)))console.log(k,r.wdl,r.draws,r.score,r.gain,r.drawGain,r.vsShift,r.winGain)
}
