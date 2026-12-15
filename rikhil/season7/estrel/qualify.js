import {decode,evolve} from './evolve.js'
import {file,core,shift,train,run,load} from './games.js'
import {rank} from './stats.js'
import {digest} from '../matched.js'
import {build} from '../builds.js'
import {save} from '../../season6/common.js'
import assert from 'node:assert/strict'
export const conditions=[...core,...shift]
export function shortlist(){
 const pool=new Map()
 for(const {ranking,genes} of load('evolution')){
  const control=ranking.find(q=>q.id==='School')
  for(const q of ranking){
   if(q===control)continue
   const p=decode(genes[q.id]),key=digest(p)
   const row=pool.get(key)??{p,n:0,sum:0}
   row.n++
   row.sum+=q.objective-control.objective
   pool.set(key,row)
  }
 }
 const rows=[...pool.values()].sort((a,b)=>b.sum/(3+b.n)-a.sum/(3+a.n))
 const selected=new Set(rows.slice(0,4))
 for(const test of [p=>p.tether,p=>p.w,p=>!p.w&&!p.tether,p=>p.n>=3]){
  const r=rows.find(x=>test({...x.p,n:x.n})&&!selected.has(x))
  if(r)selected.add(r)
 }
 const players={School:{},Circle:load('screen').spec.players.Circle}
 let i=0
 for(const {p} of selected)players['Finalist'+i++]=p
 for(const [name,stats] of Object.entries({Glass:[7,7,5,7,7],Rush:[7,7,7,5,7],Split:[7,7,6,6,7]}))
  players[name]={...rows[0].p,build:build(52,[...stats,0,0,0])}
 return players
}
export function choose(data){
 const q=rank(data).find(q=>q.id!=='School')
 return data.spec.players[q.id]
}
if(import.meta.main){
 assert.deepEqual(JSON.parse(JSON.stringify(evolve(true))),load('evolution'))
 const data=run('qualify',{players:shortlist(),bench:train,seed:1793200000,conditions,n:3})
 console.log(rank(data))
 save(file('local'),choose(data))
}
