import {interval} from '../stats.js'
import {read,save} from '../../season6/common.js'
import {file,modes} from './pick.js'
import {gate,spread} from './open.js'
import {run,model,survey} from './run.js'
export function unpack(data,id){
 const {n,seed,enemies,conditions}=data
 return data.rows[id].map(([result,ticks,own,other],i)=>{
   const enemy=enemies[Math.floor(i/(n*2))%enemies.length]
   const mode=conditions[Math.floor(i/(n*2*enemies.length))]
   return {seed:seed+Math.floor(i/2),seat:i%2,enemy,mode,condition:enemy+'/'+mode,result,ticks,own,other}
 })
}
export function compare(data,id,accept=()=>true){
 const rows=unpack(data,id).filter(accept),base=unpack(data,'Gate').filter(accept)
 const counts=g=>[1,0,-1].map(x=>g.filter(q=>q.result===x).length)
 const seed=1679000000+data.seed%1000000
 return {counts:counts(rows),control:counts(base),score:interval(rows,null,4000,seed),difference:interval(rows,base,4000,seed)}
}
export function summarize(data){
 const report={}
 for(const id of Object.keys(data.rows)){
   if(id==='Gate')continue
   report[id]={all:compare(data,id)}
   for(const k of data.enemies)report[id][k]=compare(data,id,x=>x.enemy===k)
   for(const k of data.conditions)report[id][k]=compare(data,id,x=>x.mode===k)
 }
 return report
}
export async function measure(){
 const {selected,players:pool}=read(file('finalists'))
 const players={Gate:gate,Kitehawk:selected}
 const alternate=JSON.stringify(selected)===JSON.stringify(pool.Learned)?pool.Picked:pool.Learned
 players.Ablation=alternate
 const sets=[
   ['primary',1677000000,20,{...spread,Tidal:model('tidal'),Sextant:model('sextantgru')}],
   ['controls',1677500000,8,{Atlas:model('atlas'),Maple:survey.Maple,Flank:survey.Flank,Orbit:model('orbit'),Bolt:model('bolt'),Hunter:survey.Hunter}]
 ]
 for(const [name,seed,n,enemies] of sets){
   const data=await run(name,players,seed,n,1500,enemies,modes)
   const report=summarize(data)
   if(name==='primary'){
     for(const id of Object.keys(report)){
       report[id].fresh=compare(data,id,q=>!(q.enemy in spread))
       report[id].familiar=compare(data,id,q=>q.enemy in spread)
     }
   }
   console.log(name,report.Kitehawk)
   save(file(name),{players,data,report})
 }
}
if(import.meta.main)await measure()
