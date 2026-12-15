import {modes} from '../polar/bench.js'
import {save,read} from '../../season6/common.js'
import {targets,run,schedule,file} from './games.js'
import {variant} from './search.js'
import {interval} from '../stats.js'
import {opening} from '../wild/field.js'
import {entireField} from '../sextant/panel.js'

export const others=Object.fromEntries(Object.entries(entireField).filter(([,w])=>![19,28].includes(w.build.tank)))
export const difficult=['sampled','burst','far','physics','clean']
export function rivals(seed){
 const pool={}
 for(let j=0;j<10;j++)for(const [i,k] of ['Hunter','Predator'].entries())pool[k+j]=variant(k,seed+2*j+i,.7+j*.12)
 return pool
}
export function draw(data,pool){
 const slots=schedule(data.config)
 const opponents={}
 for(const key of ['Hunter','Predator']){
   const scores=[]
   for(const k of Object.keys(pool).filter(k=>k.startsWith(key))){
     let score=0
     for(const [i,q] of slots.entries())if(q.enemy===k){
       const [v,,own,other]=data.rows.Haven2[i]
       score+=(1-v)/2+.08*(other-own)/180
     }
     scores.push({k,score})
   }
   for(const {k} of scores.sort((a,b)=>b.score-a.score).slice(0,3))opponents[k]=pool[k]
   opponents[key+'Alternate']=opening(targets[key].build.tank,1)
 }
 return opponents
}
function decode(data,k){
 const slots=schedule(data.config)
 return data.rows[k].map(([result,ticks,own,opp,change],i)=>{
   const q=slots[i]
   return {...q,mode:q.condition,condition:q.enemy+'/'+q.condition,result,ticks,own,opp,change}
 })
}
export function compare(data,filter=()=>true,id='Auk'){
 const a=decode(data,id).filter(filter),b=decode(data,'Haven2').filter(filter)
 const count=g=>[1,0,-1].map(v=>g.filter(q=>q.result===v).length)
 return {score:interval(a,null,4000,1947000000),diff:interval(a,b,4000,1947000000),
  counts:count(a),control:count(b),changed:a.filter(q=>q.change>0).length}
}
export function summarize(data){
 const report={all:compare(data)}
 if(data.config.enemies.length>12){
   const labels=data.config.enemies.filter(enemy=>decode(data,'Auk').some(q=>q.enemy===enemy&&q.change))
   report.labels=labels
   return report
 }
 for(const enemy of data.config.enemies)report[enemy]=compare(data,q=>q.enemy===enemy)
 for(const kind of ['Hunter','Predator'])report[kind]=compare(data,q=>q.enemy.startsWith(kind))
 for(const mode of data.config.conditions)report[mode]=compare(data,q=>q.mode===mode)
 report.difficult=compare(data,q=>difficult.includes(q.mode))
 report.remaining=compare(data,q=>!difficult.includes(q.mode))
 if(data.config.enemies.some(k=>k.endsWith('Alternate'))){
   report.changed=compare(data,q=>!q.enemy.endsWith('Alternate'))
   report.alternate=compare(data,q=>q.enemy.endsWith('Alternate'))
 }
 return report
}
export function verify(extended=false){
 const seed=extended?1948400000:1946000000,tag=extended?'merge-':''
 const players={Haven2:null,Auk:read(file(tag+'local'))}
 const pool=rivals(seed+50000)
 // Weakness screening never sees the new actor. Neither the screen
 // nor the measured outcomes are used in policy fitting or selection.
 const screen=run(tag+'screen',{Haven2:null},pool,seed,difficult,3,1400)
 const hard=draw(screen,pool)
 for(const [label,n,bench,conditions,offset] of [
  ['fixed',16,targets,Object.keys(modes),10000],
  ['hard',4,hard,Object.keys(modes),20000],
  ['other',1,others,['center','sampled','burst','physics'],30000]
 ]){
   const name=tag+label
   const packet=run(name,players,bench,seed+offset,conditions,n)
   const report=summarize(packet)
   save(file(name),{...packet,report})
   console.log(label,report.all,report.difficult,report.labels)
 }
}
if(import.meta.main)verify(process.argv.includes('--merge'))
