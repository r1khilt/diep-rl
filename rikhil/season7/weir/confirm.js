import {save,read} from '../../season6/common.js'
import {schedule,play} from './game.js'
import {compare} from './verify.js'
import {target,rivals} from './fit.js'
import {interval} from '../stats.js'
import {summarize} from '../league.js'
import assert from 'node:assert/strict'
const model=read('season7/weir/learned.json')
const enemies={...target,...rivals(1935600000,7)}
const records={Haven2:[],Weir:[]}
let mode
for(const q of schedule(1935700000,14,enemies,['burst','reduced','heavy','centerLoss','offsetLoss','longBurst'])){
 if(mode!==q.condition){mode=q.condition;console.log(mode,records.Weir.length)}
 const a=play(q,enemies[q.enemy],{...model,fixed:0})
 const b=play(q,enemies[q.enemy],model)
 assert.deepEqual(a.x,b.x)
 records.Haven2.push(a)
 records.Weir.push(b)
}
const stats=compare(records)
for(const [name,mask] of Object.entries({
 fresh:g=>['offsetLoss','longBurst'].includes(g.condition),
 ...Object.fromEntries([...new Set(records.Weir.map(g=>g.condition))].map(k=>[k,g=>g.condition===k]))})){
 const a=records.Haven2.filter(mask),b=records.Weir.filter(mask)
 stats[name]={Haven2:summarize(a),Weir:summarize(b),delta:interval(b,a,4000,1930000000),
   counts:[0,1,2,3].map(i=>b.filter(g=>g.pick===i).length)}
}
const rows=Object.values(records).flat()
const usage={jobs:rows.length,ticks:rows.reduce((s,g)=>s+g.ticks,0)}
save('runs/s7/weir-confirm.json',records)
save('season7/weir/confirm.json',{usage,stats})
console.log(usage,stats.all,stats.fresh)
