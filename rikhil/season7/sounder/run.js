import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {interval} from '../stats.js'
import {vortex,training,held,play,path,schedule} from './game.js'
import {cohort} from './panel.js'
import {createSounder} from './signal.js'
import {mutate} from '../wild/shards.js'
import {rng} from '../../sim/engine.js'
export function fresh(){
 const wild=read('season7/wild/first-wave.json').roster[52]
 const roster={
   Balanced:read('season7/quay/balanced.json'),
   Scaled:read('season7/bastion/scaled.json'),
   WildA:mutate(wild,'current',rng(1795495000),1),
   WildB:mutate(wild,'current',rng(1795495001),1.4)
 }
 assert.equal(new Set([...Object.values(training),...Object.values(held),...Object.values(roster)].map(digest)).size,11)
 return roster
}

export function configs(){
 const {model}=read(path('fit'))
 return {Vortex:null,Escort:{aim:true},Sounder:{aim:true,model},Rush:{motion:1,model},Close:{motion:1,model,aim:true},Retreat:{motion:-1,model,aim:true}}
}
function family(id){
 if(id==='selection')return {roster:training,jobs:cohort(training,1795030000,10),arms:configs()}
 const {Vortex,Escort,Sounder}=configs(),candidate=read(path('model'))
 const arms={Vortex,Escort,Sounder,Selected:candidate}
 if(id==='hidden')return {roster:held,jobs:cohort(held,1795100000,24),arms:dedup(arms)}
 if(id==='fresh'){
   const roster=fresh()
   return {roster,jobs:cohort(roster,1795150000,12),arms:{Vortex,Selected:candidate}}
 }
 if(id==='repeat')return {roster:held,jobs:cohort(held,1795250000,60,false),arms:{Vortex,Selected:candidate}}
 if(id==='ordinary')return {roster:held,jobs:cohort(held,1795200000,40,false),arms:{Vortex,Selected:candidate}}
 if(id==='negative'){
   const p=read('season7/wild/first-wave.json').roster
   const roster=Object.fromEntries([11,12,17,26,48,49,54,43,25,10,55,34].filter(i=>p[i]).map(i=>['Class'+i,p[i]]))
   return {roster,jobs:schedule(roster,1795300000,3,['sampled','far']),arms:{Vortex,Selected:candidate}}
 }
 throw Error('Unknown study')
}
function dedup(arms){
 const seen=new Set(),out={}
 for(const [name,model] of Object.entries(arms).reverse()){
   if(seen.has(digest(model)))continue
   seen.add(digest(model))
   out[name]=model
 }
 return Object.fromEntries(Object.entries(out).reverse())
}
export function stats(rows,key){
 const games=id=>rows.map(({job,results})=>({...job,result:results[id][0]}))
 const g=games(key),b=games('Vortex')
 const count=value=>g.filter(r=>r.result===value).length
 const w=count(1),l=count(-1),d=count(0)
 const active=rows.filter(r=>r.results[key][4]>0).length
 const changed=rows.filter(r=>r.results[key][5]>0).length
 const grid=[[0,0,0],[0,0,0],[0,0,0]]
 for(let i=0;i<g.length;i++)grid[1-b[i].result][1-g[i].result]++
 return {w,l,d,score:(w+.5*d)/g.length,delta:interval(g,b,4000,1795499000),active,changed,grid}
}
export function summarize(out){
 const keys=Object.keys(out.rows[0].results)
 return Object.fromEntries(keys.map(k=>[k,stats(out.rows,k)]))
}
export function check(id,out){
 const {roster,jobs,arms}=family(id)
 assert.equal(out.hash,digest({roster,jobs,arms,vortex}))
 assert.deepEqual(out.rows.map(r=>r.job),jobs)
 for(const {results} of out.rows){
   assert.deepEqual(Object.keys(results),Object.keys(arms))
   for(const [result,t,x,y,active,changed] of Object.values(results)){
     assert.ok(t>0&&t<=1500&&active>=changed&&changed>=0)
     assert.equal(result,+(x>0)-+(y>0))
   }
 }
 return summarize(out)
}
export function run(id){
 const {roster,jobs,arms}=family(id)
 const out={hash:digest({roster,jobs,arms,vortex}),rows:[]}
 const start=performance.now()
 for(const job of jobs){
   const results={}
   for(const [key,config] of Object.entries(arms)){
     const g=play(job,roster,config?(side,base)=>createSounder(config,side,base):null)
     results[key]=[g.result,g.ticks,...g.hp,g.active??0,g.changes??0]
   }
   out.rows.push({job,results})
   if(out.rows.length%32===0){
     save(path(id),out)
     console.log(id,out.rows.length,'cases',Math.round((performance.now()-start)/1000),'s')
   }
 }
 save(path(id),out)
 const table=summarize(out)
 if(id==='selection'){
   const best=Object.keys(arms).slice(1).reduce((a,b)=>table[a].score>=table[b].score?a:b)
   console.log('selected',best)
   save(path('model'),arms[best])
 }
 console.log(id,JSON.stringify(table))
}
if(import.meta.main)for(const k of process.argv.slice(2)){
 if(k==='report')for(const id of ['selection','hidden','fresh','ordinary','repeat','negative'])console.log(id,check(id,read(path(id))))
 else run(k)
}
