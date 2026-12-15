import {read,save} from '../../season6/common.js'
import {schedule,play} from './game.js'
import {target,rivals} from './fit.js'
import {compare} from './verify.js'
import {interval} from '../stats.js'
import {summarize} from '../league.js'
const model=read('season7/weir/tidefit.json').model
const enemies={...target,...read('season7/weir/challenge.json').challengers,...rivals(1939100000,6)}
const records={Haven2:[],Weir:[]}
let mode
for(const q of schedule(1939200000,14,enemies,['burst','reduced','heavy','centerLoss'])){
 if(mode!==q.condition){mode=q.condition;console.log(mode,records.Weir.length)}
 records.Haven2.push(play(q,enemies[q.enemy],{tide:true,keep:true}))
 records.Weir.push(play(q,enemies[q.enemy],model))
}
const stats=compare(records)
for(const [name,mask] of Object.entries({
 novelMode:g=>g.condition!=='burst',novelPolicy:g=>/^G[0-9]/.test(g.enemy),
 adversary:g=>g.enemy.startsWith('Counter'),reduced:g=>g.condition==='reduced',heavy:g=>g.condition==='heavy',
 centerLoss:g=>g.condition==='centerLoss'})){
 const a=records.Haven2.filter(mask),b=records.Weir.filter(mask)
 stats[name]={Haven2:summarize(a),Weir:summarize(b),delta:interval(b,a,4000,1930000000)}
}
const rows=Object.values(records).flat()
const usage={jobs:rows.length,ticks:rows.reduce((s,g)=>s+g.ticks,0)}
save('runs/s7/weir-tidecheck.json',records)
save('season7/weir/tidecheck.json',{usage,stats})
console.log(usage,stats.all,stats.novelMode)
