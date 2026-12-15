import assert from 'node:assert/strict'
import {play,schedule} from './game.js'
import {target,rivals} from '../../weir/fit.js'
import {summarize} from '../../league.js'
import {interval} from '../../stats.js'
import {entireField} from '../../sextant/panel.js'
import {modes} from '../../polar/bench.js'
import {read,save} from '../../../season6/common.js'
const file=k=>'season7/harbor/reef/'+k+'.json'
const {routes}=read(file('train')),{early}=read(file('early'))
const burstOnly=process.argv[2]==='burst'
const model=burstOnly?{routes:{burst:routes.burst}}:{routes,early}
save(file(burstOnly?'burst-model':'model'),model)
function compare(rows){
 const a=rows.map(r=>r[0]),b=rows.map(r=>r[1])
 const grid=Array.from({length:3},()=>[0,0,0])
 for(const [x,y] of rows)grid[x.result+1][y.result+1]++
 return {Variable:summarize(a),Reef:summarize(b),grid,changes:b.filter(g=>g.changes).length,
   commands:b.reduce((s,g)=>s+g.changes,0),delta:interval(b,a,4000,2019000000)}
}
function run(label,seed,n,enemies,conditions){
 const rows=[]
 let last
 for(const q of schedule(seed,n,enemies,conditions)){
  if(last!==q.condition)console.error(label,last=q.condition,rows.length)
  const b=enemies[q.enemy]
  const x=play(q,b,{keep:true}),y=play(q,b,model)
  if(!y.changes)assert.deepEqual([x.hp,x.ticks,x.result],[y.hp,y.ticks,y.result])
  rows.push([x,y])
 }
 const stats={all:compare(rows)}
 for(const k of conditions)stats[k]=compare(rows.filter(r=>r[0].condition===k))
 for(const k of Object.keys(enemies))stats[k]=compare(rows.filter(r=>r[0].enemy===k))
 if(enemies.GunnerTrapper)stats.transfer=compare(rows.filter(r=>r[0].enemy!=='GunnerTrapper'))
 for(const seat of [0,1])stats['seat'+seat]=compare(rows.filter(r=>r[0].seat===seat))
 save(file(label),stats)
 console.log(label,stats.all,stats.transfer)
}
const off=Object.fromEntries(['Gunner','AutoGunner','AutoTrapper','Trapper','TriTrapper','MegaTrapper','Overtrapper','Battleship','Factory','Twin'].map(k=>[k,entireField[k]]))
if(burstOnly){
 run('burst-check',2014000000,30,{...target,...rivals(2015100000,9)},['burst'])
 run('burst-shift',2016000000,8,rivals(2017100000,5),['jitter','uneven','loss','longBurst','heavy','reduced'])
}else{
run('off',2011000000,1,off,['burst','jitter','sampled'])
run('verify',2012000000,8,{...target,...rivals(2011100000,5)},Object.keys(modes))
run('stress',2013000000,6,rivals(2013100000,4),['longBurst','heavy','offsetLoss','reduced'])
}
