import {targets,file,run,schedule} from './games.js'
import {read,save} from '../../season6/common.js'
import {rivals} from '../orrery/recipe.js'
import {entireField} from '../sextant/panel.js'
import {modes} from '../polar/bench.js'
import {interval} from '../stats.js'
import {opening} from '../wild/field.js'
import assert from 'node:assert/strict'
export function report(data){
 const slots=schedule(data.config)
 const scores={}
 const panels={all:()=>true}
 if(data.config.enemies.length<=12)for(const key of Object.keys(targets))panels[key]=q=>q.enemy.startsWith(key)
 if(data.config.enemies.some(k=>k.endsWith('Alt'))){
  panels.mutations=q=>!q.enemy.endsWith('Alt')
  panels.openings=q=>q.enemy.endsWith('Alt')
  for(const k of Object.keys(targets))panels[k+'Mutations']=q=>q.enemy.startsWith(k)&&!q.enemy.endsWith('Alt')
 }
 for(const [group,filter] of Object.entries(panels)){
  const out=scores[group]={}
  const decode=key=>data.rows[key].map(([result,ticks,own,opp,change],i)=>{
   const q=slots[i]
   return {...q,condition:q.enemy+'/'+q.condition,result,ticks,change}
  }).filter(filter)
  const base=decode('Variable')
  for(const k of Object.keys(data.players)){
   const row=decode(k)
   out[k]={counts:[1,0,-1].map(v=>row.filter(q=>q.result===v).length),changed:row.filter(q=>q.change).length,
    diff:interval(row,base,4000,1990980000)}
   if(k!=='Variable'&&k!=='Haven2')for(const [i,g] of data.rows[k].entries())if(!g[4])assert.deepEqual(g.slice(0,4),data.rows.Variable[i].slice(0,4))
  }
 }
 return scores
}
export function fresh(){
 const bench=rivals(Object.keys(targets),1990300000,4,false,targets)
 for(const [key,w] of Object.entries(targets))bench[key+'Alt']=opening(w.build.tank,1)
 return bench
}
export const others=Object.fromEntries(Object.entries(entireField).filter(([,w])=>![40,43].includes(w.build.tank)))
export function verify(p){
 const all=Object.keys(modes)
 save(file('local'),p)
 const players={Variable:null,Yawl:p}
 for(const [key,bench,seed,conditions,n] of [
  ['fixed',targets,1990310000,all,5],
  ['fresh',fresh(),1990320000,all,2],
  ['other',others,1990330000,['center','sampled','burst','physics'],1]
 ]){
  const data=run(key,key==='other'?players:{...players,Haven2:null},bench,seed,conditions,n)
  console.log(key,JSON.stringify(report(data)))
 }
}
export const selected=()=>({weights:{Auto5:read(file('weights')).Auto5},drive:-1.4,driveOnly:'Streamliner'})
if(import.meta.main)verify(selected())
