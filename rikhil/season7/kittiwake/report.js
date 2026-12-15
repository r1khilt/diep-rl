import {read,save} from '../../season6/common.js'
import {file} from './game.js'
import assert from 'node:assert/strict'
const load=k=>read(file(k))
const tally=games=>({games:games.length,ticks:games.reduce((s,g)=>s+g.ticks,0)})
const sum=rows=>rows.reduce((s,v)=>({games:s.games+v.games,ticks:s.ticks+v.ticks}),{games:0,ticks:0})
const ledger={fit:sum(Object.values(load('teacher').ledger)),survey:tally(load('survey'))}
for(const k of ['screen-burst','screen-sampled','select-burst','select-sampled','confirm','shift','off','hybrid-main','hybrid-shift','hybrid-off','strict-main','strict-shift','strict-off']){
 const rows=load(k+'-rows')
 for(let i=0;i<rows.length;i+=2)for(const name of Object.keys(rows[i])){
  const a=rows[i][name],b=rows[i+1][name]
  assert.deepEqual([a.seat,b.seat,a.seed,a.enemy,a.condition],[0,1,b.seed,b.enemy,b.condition])
  for(const g of [a,b])assert.equal(g.result,Number(g.hp[0]>0)-Number(g.hp[1]>0))
 }
 ledger[k]=tally(rows.flatMap(Object.values))
}
for(const k of ['cost','hybrid-cost','strict-cost'])ledger[k]=tally(load(k).streams)
ledger.ablation=tally(load('ablation').gs)
const diagnostics=sum(Object.values(load('diagnose')))
const report={ledger,total:sum(Object.values(ledger)),nativeCalibration:{games:diagnostics.games,sourceTicks:diagnostics.ticks}}
save(file('report'),report)
console.log(report)
