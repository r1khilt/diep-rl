import assert from 'node:assert/strict'
import {read,save,count} from '../../season6/common.js'
import {estimate} from '../polar/score.js'
import {classes,enemies,channels,play,pair,wild} from './games.js'
import {file} from './search.js'

export function config(b){
 return Object.fromEntries(classes.map(id=>[id,read(file('select',id,b)).head]))
}
export function schedule(b,n){
 assert.ok(Number.isInteger(b)&&b>=0&&b<80&&Number.isInteger(n)&&n>=1&&n<=128)
 let seed=1608100000+b*20000
 return classes.flatMap(id=>['',3,4,5,6,7].flatMap(i=>channels.flatMap(mode=>{
   const list=Array.from({length:n},()=>pair(seed++,id+i,mode)).flat()
   return list
 })))
}
export function evaluate(b,n,model=config(b),tag='validation'){
 const rows=[],jobs=schedule(b,n)
 for(const q of jobs){
   const games=['Equinox','GRU',model].map(w=>play(q,w))
   const [a,g,l]=games
   if(l.kind)assert.ok(q.enemy.startsWith(l.kind))
   if(!l.changes)assert.deepEqual([g.result,g.ticks,g.hp],[l.result,l.ticks,l.hp])
   rows.push(games)
   if(rows.length%(2*n)===0){
     console.log(q.enemy,q.mode,...games.map((_,i)=>rows.slice(-2*n).reduce((s,r)=>s+(r[i].result+1)/2,0)),rows.slice(-2*n).filter(r=>r[2].changes).length)
     save(file(tag,'all',b),{b,n,model,rows})
   }
 }
}
const total=rows=>rows.reduce((s,r)=>({games:s.games+r.games,ticks:s.ticks+r.ticks}),{games:0,ticks:0})
function summarize(rows){
 const groups=[0,1,2].map(i=>rows.map(r=>({...r[i],condition:r[i].mode,tank:enemies[r[i].enemy].build.tank})))
 return {scores:groups.map(count),vsEquinox:estimate(groups[2],groups[0],true,1609990000),
   vsGRU:estimate(groups[2],groups[1],true,1609990000),activated:groups[2].filter(g=>g.changes).length,
   detected:groups[2].filter(g=>g.kind).length}
}
export function report(b,train=b,tag='validation'){
 const {n,model,rows}=read(file(tag,'all',b))
 const jobs=schedule(b,n)
 assert.equal(rows.length,jobs.length)
 for(const [i,games] of rows.entries()){
   assert.equal(games.length,3)
   for(const {enemy,seed,seat,mode} of games)assert.deepEqual({enemy,seed,seat,mode},jobs[i])
 }
 const matched=rows.map(g=>[...g.map(r=>r.result),...g.map(r=>r.ticks),g[2].changes])
 const all=summarize(rows)
 const details={}
 for(const id of classes){
   const search=read(file('search',id,train)),selection=read(file('select',id,train))
   assert.equal(search.history.length,search.gens)
   const subset=rows.filter(([q])=>q.enemy.startsWith(id))
   const sub=f=>summarize(subset.filter(([q])=>f(q)))
   details[id]={training:total(search.history.flat()),selection:total(selection.rows),
     screen:selection.rows.map(({p,...r})=>r),original:sub(q=>q.enemy===id),
     variants:sub(q=>q.enemy!==id),combined:summarize(subset),
     modes:Object.fromEntries(channels.map(m=>[m,sub(q=>q.mode===m)]))}
 }
 const usage=total([...all.scores,...Object.values(details).flatMap(v=>[v.training,v.selection])])
 const result={b,n,train,model,all,usage,details,matched}
 save(file('report','all',b),result)
 console.log(usage,all)
 for(const id of classes)console.log(id,details[id].combined,details[id].variants)
}
export function audit(b){
 const model=config(b),rows=[]
 let seed=1609750000
 for(const enemy of Object.keys(wild)){
   if(['25','55'].includes(enemy))continue
   for(const mode of ['center','sampled','burst','uneven'])for(const job of pair(seed++,enemy,mode)){
     const r=play(job,model)
     rows.push([r.seed,r.seat,r.enemy,r.mode,r.kind,r.changes,r.ticks])
   }
 }
 const result={games:rows.length,ticks:rows.reduce((s,r)=>s+r[6],0),flags:rows.filter(r=>r[4]),rows}
 save(file('audit','all',b),result)
 console.log(result.games,result.ticks,result.flags)
}
if(import.meta.main){
 const [task,b,n]=process.argv.slice(2)
 assert.ok(['audit','evaluate','report'].includes(task))
 if(task==='audit')audit(+b)
 else if(task==='evaluate')evaluate(+b,+n)
 else report(+b)
}
