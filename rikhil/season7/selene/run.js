import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {interval} from '../stats.js'
import {path,training,held,feeds,schedule,play,vortex} from './game.js'
import {createSelene} from './index.js'
import {createAgent} from '../../season4/agents.js'
import {Lumen as lumen} from '../lumen/recipe.js'
const Vortex=null,Selene={},Straight={straight:true},Direct={direct:true},Press={pressure:true},Fixed={fixed:true}
export function panel(id){
 if(id==='screen')return {roster:training,jobs:schedule(training,1799521000,1,['lag5','thin','longView']),arms:{Vortex,Straight,Direct,Selene,Press,Fixed}}
 if(id==='confirm')return {roster:held,jobs:schedule(held,1799530000,1,feeds),arms:{Vortex,Lumen:{lumen:true,skip:true},Selene,Layer:{lumen:true},Press}}
 if(id==='duel')return {roster:{Lumen:lumen},jobs:schedule({Lumen:lumen},1799540000,2,feeds),arms:{Vortex,Selene,Layer:{lumen:true},Press}}
 throw Error('Unknown Selene study')
}
export function report(rows,key){
 const games=id=>rows.map(({job,out})=>({...job,result:out[id][0]}))
 const g=games(key),b=games('Vortex')
 const grid=[[0,0,0],[0,0,0],[0,0,0]],usage=[0,0,0,0]
 for(let j=0;j<g.length;j++){
   grid[1-b[j].result][1-g[j].result]++
   rows[j].out[key].slice(4).forEach((x,i)=>usage[i]+=x)
 }
 const count=v=>g.filter(q=>q.result===v).length
 const w=count(1),l=count(-1),d=count(0)
 return {w,l,d,score:(w+.5*d)/g.length,delta:interval(g,b,4000,1799995000),usage,grid}
}
export function check(id,data){
 const {roster,jobs,arms}=panel(id)
 assert.equal(data.hash,digest({roster,jobs,arms,vortex,...(id==='confirm'?{lumen}:{}),net:read(path('model'))}))
 assert.deepEqual(data.rows.map(r=>r.job),jobs)
 for(const {out} of data.rows){
   assert.deepEqual(Object.keys(out),Object.keys(arms))
   for(const [r,t,x,y,h,k,a,m] of Object.values(out)){
     assert.equal(r,+(x>0)-+(y>0))
     assert.ok(t>0&&t<=1500&&h>=k&&h>=a&&h>=m)
   }
 }
 return Object.fromEntries(Object.keys(arms).map(k=>[k,report(data.rows,k)]))
}
export function run(id){
 const {roster,jobs,arms}=panel(id)
 const data={hash:digest({roster,jobs,arms,vortex,...(id==='confirm'?{lumen}:{}),net:read(path('model'))}),rows:[]}
 const start=performance.now()
 for(const job of jobs){
   const out={}
   for(const [name,c] of Object.entries(arms)){
     const g=play(job,roster,c?(side,base)=>{
       const pilot=c.lumen?createAgent(lumen,side):base
       return c.skip?pilot:createSelene(c,side,pilot)
     }:null)
     out[name]=[g.result,g.ticks,...g.hp,g.active??0,g.changed??0,g.moved??0,g.flipped??0]
   }
   data.rows.push({job,out})
   if(data.rows.length%7===0){
     save(path(id),data)
     console.log(id,data.rows.length,Math.round((performance.now()-start)/1000),'seconds')
   }
 }
 save(path(id),data)
 console.log(JSON.stringify(check(id,data)))
}
if(import.meta.main)for(const id of process.argv.slice(2))run(id)
