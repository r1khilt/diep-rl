import {Solstice} from '../solstice/recipe.js'
import {read,save} from '../../season6/common.js'
import {interval} from '../stats.js'
import {child,learn,modes,schedule} from './diagnose.js'
import {play} from './games.js'
import {hash} from './shard.js'
import assert from 'node:assert/strict'
export const path='season7/helixmove/'
export function plan(stage,record){
 const {policy,placebo}=record
 const bot=helix=>({...Solstice,helix})
 const players={Solstice,Helix:bot(policy),Shuffled:bot(placebo)}
 const Fixed=bot({id:1,start:24,period:32})
 if(stage==='dev')return {players:{...players,Fixed},bench:learn,seed:1502000000,n:5,conditions:modes}
 if(stage==='rescue')return {players:{Solstice,
   Rescue:bot({...policy,health:.52,period:24}),
   Helix:bot({...policy,health:.35,period:16}),
   Retreat:bot({id:3,start:24,period:16,health:.35})},
   bench:learn,seed:1502100000,n:6,conditions:modes}
 const safe=net=>bot({...net,health:.35,period:16})
 const gated={Solstice,Helix:safe(policy),Shuffled:safe(placebo)}
 if(stage==='repeat')return {players:gated,bench:learn,seed:1502200000,n:10,conditions:modes}
 const fresh={Orbitals:child('orbitals'),Breakwater:child('breakwater')}
 if(stage==='test')return {players:gated,bench:fresh,seed:1503000000,n:12,conditions:modes}
 if(stage==='off')return {players:{Solstice,Helix:safe(policy)},bench:{Flank:child('flank')},seed:1504000000,n:4,conditions:modes}
 if(stage==='large')return {players:{...gated,Retreat:bot({id:3,start:24,health:.35,period:16})},bench:{...learn,...fresh},seed:1505000000,n:96,conditions:modes}
 throw Error('unknown panel')
}
export function analyze(data,record){
 const c=plan(data.stage,record)
 assert.equal(hash(c),data.hash)
 const layout=schedule(c.seed,c.n,c.conditions,c.bench)
 const rows={}
 for(const k of Object.keys(c.players)){
   assert.equal(data.rows[k].length,layout.length)
   rows[k]=layout.map((r,i)=>{
     const [result,ticks,windows,used,changes]=data.rows[k][i]
     assert.ok([-1,0,1].includes(result)&&ticks>0&&ticks<=1500)
     assert.ok(windows>=used&&used*8>=changes)
     return {...r,result,ticks,windows,used,changes,condition:r.enemy+'/'+r.condition}
   })
 }
 assert.equal(data.usage.jobs,layout.length*Object.keys(c.players).length)
 assert.equal(data.usage.ticks,Object.values(rows).flat().reduce((n,r)=>n+r.ticks,0))
 const result={}
 for(const group of ['all',...Object.keys(c.bench),...c.conditions]){
   const subset=v=>v.filter(r=>group==='all'||r.enemy===group||r.condition.endsWith('/'+group))
   result[group]={}
   for(const [id,games] of Object.entries(rows)){
     const g=subset(games)
     const sum=key=>g.reduce((s,q)=>s+q[key],0)
     result[group][id]={wdl:[1,0,-1].map(k=>g.filter(q=>q.result===k).length),
       score:g.reduce((s,q)=>s+(q.result+1)/2,0)/g.length,windows:sum('windows'),used:sum('used'),changes:sum('changes'),
       delta:id==='Helix'?null:interval(subset(rows.Helix),g,4000,c.seed)}
   }
 }
 return result
}
if(import.meta.main){
 const [stage,model='pilot']=process.argv.slice(2)
 const record=read('runs/s7/helixmove-fit-'+model+'.json')
 const c=plan(stage,record),slots=schedule(c.seed,c.n,c.conditions,c.bench)
 const jobs=Object.keys(c.players).flatMap(actor=>slots.map(q=>({...q,actor})))
 const rows=Object.fromEntries(Object.keys(c.players).map(k=>[k,[]]))
 const usage=await play(c.players,c.bench,1500,jobs,(g,i,u)=>{
   const id=jobs[i].actor,{windows=0,used=0,changes=0}=g.sample??{}
   rows[id][i%slots.length]=[g.result,g.ticks,windows,used,changes]
   if(u.jobs%slots.length===0)console.log(id,u.jobs,u.ticks,u.ms,rows[id].reduce((s,q)=>s+(q[0]+1)/2,0)/slots.length)
 })
 const data={stage,model,hash:hash(c),usage,rows}
 save('runs/s7/helixmove-'+stage+'-'+model+'.json',data)
 console.log(analyze(data,record).all)
}
