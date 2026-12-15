import {run,load,file,schedule,core,shift} from './games.js'
import {learning} from './panel.js'
import {metrics,select,design,search} from './search.js'
import {digest} from '../matched.js'
import {save} from '../../season6/common.js'
import {ridge} from '../estrel/fit.js'
import {features,choose} from './context.js'
import assert from 'node:assert/strict'
export const conditions=[...core,...shift]
export function shortlist(){
 const pool=new Map()
 for(let g=0;g<design.rounds;g++){
  const data=load('round'+g),scores=metrics(data)
  const b=scores.find(q=>q.id==='Restored')
  for(const row of scores.filter(q=>q.id.startsWith('A'))){
   const p=data.spec.players[row.id],key=digest(p)
   const q=pool.get(key)??{p,n:0,all:0,heavy:0,rapid:0,sparse:0}
   q.n++
   for(const k of ['all','heavy','rapid','sparse'])q[k]+=row[k]-b[k]
   pool.set(key,q)
  }
 }
 const rows=[...pool.values()].filter(a=>a.n>=2)
 for(const q of rows)for(const k of ['all','heavy','rapid','sparse'])q[k]/=q.n+3
 return {Restored:{},...Object.fromEntries(select(rows,6).map((q,i)=>['R'+i,q.p]))}
}
export function collect(){
 const players=shortlist(),contexts=[]
 const spec={players,bench:learning,n:8,conditions,seed:1793750000}
 const slots=schedule(spec)
 const index=new Map(slots.map(({seed,seat},i)=>[2*seed+seat,i]))
 const data=run('paired',spec,(q,k)=>{
  const i=index.get(2*q.seed+q.seat)
  let decided=false
  return {observe(s){
   if(decided||s.t<20)return
   decided=true
   const x=features(s)
   if(k==='Restored')contexts[i]=x
   else assert.deepEqual(x,contexts[i])
  }}
 })
 save(file('contexts'),contexts)
 return {data,contexts}
}
const outcome=([v,t,x,y])=>(v===1?1:v===0?.2:0)+.07*(x-y)/250-.01*v*t/1500
export function fit(data,xs,lambda,penalty,fold=-1){
 const {Restored,...arms}=data.spec.players
 const weights={}
 for(const k of Object.keys(arms)){
  const m=ridge(xs.find(Boolean).length,lambda)
  xs.forEach((x,i)=>{
   if(!x||(i>>1)%5===fold)return
   m.add(x,outcome(data.rows[k][i])-outcome(data.rows.Restored[i]),1)
  })
  weights[k]=m.solve().w
 }
 return {arms,weights,penalty}
}
export function tune(data,xs){
 const scores=[]
 for(const lambda of [5,30,160,800])for(const penalty of [0,.025,.055]){
  const policies=Array.from({length:5},(_,j)=>fit(data,xs,lambda,penalty,j))
  const counts={}
  let gain=0
  for(let i=0;i<xs.length;i++){
   const k=xs[i]?choose(policies[(i>>1)%5],xs[i]):'Restored'
   counts[k]=(counts[k]??0)+1
   gain+=outcome(data.rows[k][i])-outcome(data.rows.Restored[i])
  }
  scores.push({lambda,penalty,gain:gain/xs.length,counts})
 }
 scores.sort((a,b)=>b.gain-a.gain)
 const {lambda,penalty}=scores[0]
 return {scores,policy:fit(data,xs,lambda,penalty)}
}
if(import.meta.main){
 assert.deepEqual(search(true),load('search'))
 const {data,contexts}=collect()
 const {scores,policy}=tune(data,contexts)
 save(file('cv'),scores)
 save(file('local'),{policy})
 console.log(scores[0])
}
