import assert from 'node:assert/strict'
import {read,save,count} from '../../season6/common.js'
import {estimate} from '../polar/score.js'
import {names,rivals,modes8,pair,game} from './games.js'
import {file} from './train.js'

export function config(b){
 return Object.fromEntries(names.map(id=>[id,read(file('select',id,b)).head]))
}
export function schedule(b,n){
 assert.ok(Number.isInteger(b)&&b>=0&&b<80&&Number.isInteger(n)&&n>=1&&n<=128)
 let seed=1628100000+b*20000
 return names.flatMap(id=>['',3,4,5,6,7].flatMap(i=>modes8.flatMap(mode=>Array.from({length:n},()=>pair(seed++,id+i,mode)).flat())))
}
export function evaluate(b,n,train=b){
 const rows=[],jobs=schedule(b,n),model=config(train)
 for(const q of jobs){
   const a=game(q,null),b1=game(q,model)
   if(!b1.changes)assert.deepEqual([a.result,a.ticks,a.hp],[b1.result,b1.ticks,b1.hp])
   rows.push([a,b1])
   if(rows.length%(2*n)===0){
     const recent=rows.slice(-2*n)
     console.log(q.enemy,q.mode,...[0,1].map(i=>{const {w,l,d}=count(recent.map(r=>r[i]));return [w,l,d]}),recent.filter(r=>r[1].changes).length)
     save(file('validation','all',b),{b,n,train,model,rows})
   }
 }
}
const total=rows=>rows.reduce((s,r)=>({games:s.games+r.games,ticks:s.ticks+r.ticks}),{games:0,ticks:0})
function summarize(rows){
 const [base,up]=[0,1].map(i=>rows.map(r=>({...r[i],condition:r[i].mode,tank:rivals[r[i].enemy].build.tank})))
 const seats=[0,1].map(seat=>[base,up].map(g=>count(g.filter(q=>q.seat===seat))))
 const result={base:count(base),up:count(up),delta:estimate(up,base,true,1629990000),seats,
   changed:up.filter(g=>g.changes).length,detected:up.filter(g=>g.kind).length,
   wrong:up.filter(g=>g.kind&&!g.enemy.startsWith(g.kind)).length}
 const pairs=rows.map(([a,b])=>[a.result,b.result])
 const transitions=Array.from({length:3},(_,i)=>Array.from({length:3},(_,j)=>pairs.filter(([a,b])=>a===i-1&&b===j-1).length))
 return {...result,transitions}
}
export function report(b){
 const {n,model,rows,train}=read(file('validation','all',b))
 const jobs=schedule(b,n)
 assert.equal(rows.length,jobs.length)
 for(const [i,games] of rows.entries()){
   assert.equal(games.length,2)
   for(const {enemy,seed,seat,mode} of games)assert.deepEqual({enemy,seed,seat,mode},jobs[i])
 }
 const matched=rows.map(([a,r])=>[a.result,r.result,a.ticks,r.ticks,r.changes,r.kind])
 const all=summarize(rows),details={}
 for(const id of names){
   const search=read(file('train',id,train)),selection=read(file('select',id,train))
   assert.equal(search.history.length,search.gens)
   const subset=rows.filter(([q])=>q.enemy.startsWith(id))
   const sub=f=>summarize(subset.filter(([q])=>f(q)))
   details[id]={training:total(search.history.flat()),selection:total(selection.rows),
     screen:selection.rows.map(({p,...r})=>r),original:sub(q=>q.enemy===id),
     variants:sub(q=>q.enemy!==id),combined:summarize(subset),
     byOpponent:Object.fromEntries(['',3,4,5,6,7].map(i=>[id+i,sub(q=>q.enemy===id+i)])),
     byMode:Object.fromEntries(modes8.map(m=>[m,sub(q=>q.mode===m)]))}
 }
 const usage=total([all.base,all.up,...Object.values(details).flatMap(v=>[v.training,v.selection])])
 const result={b,n,train,model,all,usage,details,matched}
 save(file('report','all',b),result)
 console.log(usage,all)
 for(const id of names)console.log(id,details[id].combined,details[id].variants)
}
if(import.meta.main){
 const [task,b,n,t]=process.argv.slice(2)
 assert.ok(['evaluate','report'].includes(task))
 if(task==='evaluate')evaluate(+b,+n,+(t??b))
 else report(+b)
}
