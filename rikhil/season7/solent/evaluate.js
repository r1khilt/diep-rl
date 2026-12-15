import assert from 'node:assert/strict'
import {createAgent} from '../../season4/agents.js'
import {read,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {interval} from '../stats.js'
import {createSolent} from './index.js'
import {play,path,vortex,schedule,held} from './game.js'

const model=()=>read(path('model'))
export async function cost(){
 const {measure}=await import('../polar/cost.js')
 const data=schedule(held,2146900000,1).filter(q=>!q.seat).map(job=>{
   const tape={...job,mode:job.condition,frames:[]}
   const g=play(job,held,null,tape)
   return {...tape,ticks:g.ticks}
 })
 const config=model()
 const factory=(id,side)=>{
   const base=createAgent(vortex,side)
   return id===null?base:createSolent(id,side,base)
 }
 const out=measure(data,{Vortex:null,Solent:config,Open:{...config,margin:0},Fixed:1},7,factory)
 save(path('cost'),out)
 console.log(out.frames,out.results)
}
export function summary(rows,id){
 const as=arm=>rows.map(({job,games})=>({...job,result:games[arm][0]}))
 const a=as(id),b=as('Vortex')
 const count=v=>a.filter(q=>q.result===v).length
 const delta=interval(a,b,4000,2146900100)
 const choices=[0,0,0,0],grid=[[0,0,0],[0,0,0],[0,0,0]]
 let changes=0,selected=0
 for(const {games} of rows){
   const g=games[id]
   choices[g[4]]++
   changes+=g[5];selected+=g[6]
   grid[1-games.Vortex[0]][1-g[0]]++
 }
 return {w:count(1),l:count(-1),d:count(0),score:(count(1)+.5*count(0))/a.length,delta,choices,selected,changes,grid}
}
export function panel(id){
 if(id==='main')return {roster:held,jobs:schedule(held,2146600000,16)}
 if(id==='diagnostic')return {roster:held,jobs:schedule(held,2146750000,8)}
 if(id==='guard'){
   const roster={...held}
   return {roster,jobs:schedule(roster,2146700000,2,['center','clean','burst'])}
 }
 if(id==='negative'){
   const {roster:pool}=read('season7/wild/first-wave.json')
   const roster={Orbit:read('models/orbit.json'),Wide:pool[43],Skimmer:pool[54]}
   return {roster,jobs:schedule(roster,2146710000,1)}
 }
 throw Error('Unknown panel')
}
function arms(id){
 const solent=model()
 if(id==='diagnostic')return {Vortex:null,Open:{...solent,margin:0}}
 const fixed=read(path('selection')).fixed
 const winner=fixed.slice(1).indexOf(Math.max(...fixed.slice(1)))+1
 return id==='main'?{Vortex:null,Fixed:winner,Solent:solent}:{Vortex:null,Solent:solent}
}
export function check(id,out){
 const {roster,jobs}=panel(id),configs=arms(id)
 assert.equal(out.hash,digest({roster,jobs,configs,vortex}))
 assert.deepEqual(out.rows.map(r=>r.job),jobs)
 for(const {games} of out.rows){
   assert.deepEqual(Object.keys(games),Object.keys(configs))
   for(const [result,ticks,x,y,choice,changes,used] of Object.values(games)){
     assert.equal(result,+(x>0)-+(y>0))
     assert.ok(ticks>0&&ticks<=1500&&Number.isInteger(ticks))
     assert.ok([0,1,2,3].includes(choice)&&changes>=0&&[0,1].includes(used))
   }
 }
 return Object.fromEntries(Object.keys(configs).map(k=>[k,summary(out.rows,k)]))
}
export function run(id){
 const {roster,jobs}=panel(id),configs=arms(id)
 const out={hash:digest({roster,jobs,configs,vortex}),rows:[]}
 const start=performance.now()
 for(const job of jobs){
   const games={}
   for(const [arm,policy] of Object.entries(configs)){
     const g=play(job,roster,policy)
     games[arm]=[g.result,g.ticks,...g.hp,g.arm??0,g.changes??0,+!!g.x]
   }
   out.rows.push({job,games})
   if(out.rows.length%48===0){
     console.log(id,out.rows.length,'cases',Math.round((performance.now()-start)/1000),'s')
     save(path(id),out)
   }
 }
 save(path(id),out)
 console.log(id,JSON.stringify(check(id,out)))
}
if(import.meta.main)for(const id of process.argv.slice(2)){
 if(id==='cost')await cost()
 else if(id==='report'){
   for(const name of ['main','guard','negative','diagnostic'])console.log(name,JSON.stringify(check(name,read(path(name)))))
   const {rows}=read(path('main'))
   for(const k of Object.keys(held))console.log(k,summary(rows.filter(r=>r.job.enemy===k),'Solent'))
 }else run(id)
}
