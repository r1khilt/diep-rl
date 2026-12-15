import {read,save} from '../../season6/common.js'
import {interval} from '../stats.js'
import {summarize} from '../league.js'
import {targets,run} from './screen.js'
import {file,mutate,subset} from './game.js'
import assert from 'node:assert/strict'
export function compare(rows){
 const out={}
 for(const name in rows[0]){
   const gs=rows.map(r=>r[name])
   const vs=k=>interval(gs,rows.map(r=>r[k]),4000,2142990000)
   const changes=gs.filter(g=>g.changes>0)
   for(const row of rows){
     const a=row[name],b=row.Rapid5
     if(!a.changes)assert.deepEqual([a.ticks,a.hp],[b.ticks,b.hp])
   }
   out[name]={...summarize(gs),changed:changes.length,actions:changes.reduce((s,g)=>s+g.changes,0),
    delta:vs('Rapid5'),...(rows[0].Drift?{vsDrift:vs('Drift')}:{})}
 }
 return out
}
export function panel(label,arms,seed,n,enemies,keys){
 run(label,arms,seed,n,enemies,keys)
 const rows=read(file(label+'-rows'))
 const summary={all:compare(rows)}
 for(const key of keys)summary[key]=compare(rows.filter(r=>r.Rapid5.condition===key))
 for(const seat of [0,1])summary['seat'+seat]=compare(rows.filter(r=>r.Rapid5.seat===seat))
 for(const k of Object.keys(enemies))summary[k]=compare(rows.filter(r=>r.Rapid5.enemy===k))
 save(file(label+'-stats'),summary)
 console.log(label,summary.all)
}
if(import.meta.main){
 const model=read(file('model'))
 const arms={Rapid5:null,Kittiwake:model,Drift:{...model,drift:true}}
 const enemies=mutate(targets,2142100000,3)
 panel('confirm',arms,2142110000,4,enemies,['burst','sampled'])
 panel('shift',arms,2142120000,2,mutate(targets,2142130000,2),['sparse','faster','slower','jitter','half'])
 const others=['Booster','Hybrid','Factory','Overlord','Annihilator','Ranger','Skimmer','OctoTank','Hunter','TripleTwin','Gunner','Sprayer','Fighter','AutoTrapper','Rocketeer','Tank']
 panel('off',{Rapid5:null,Kittiwake:model},2142140000,2,subset(others),['center','burst','sampled'])
}
