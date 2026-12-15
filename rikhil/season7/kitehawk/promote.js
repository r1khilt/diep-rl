import {read,save} from '../../season6/common.js'
import {run} from './run.js'
import {spread,refs,gate,make} from './open.js'
import {file,modes} from './pick.js'
import {rank} from './evolve.js'
import assert from 'node:assert/strict'

export function entries(branch,gather,locked){
 const {policy,constant}=branch
 const bestLocked=gather.ranking.map(q=>gather.players[q.id]).find(q=>q.kitehawk&&q.build.stats.join('')==='57777000'&&JSON.stringify(q)!==JSON.stringify(gather.selected))
 const chosen=gather.selected.kitehawk
 const stats=policy.build.stats.join('')
 const alternateStats=stats==='57777000'?'47777010':'57777000'
 const players={Gate:gate,Early:refs.Early,Picked:gather.selected,Locked:bestLocked,Learned:policy,Constant:constant,
   Stats:make(chosen,alternateStats),Motion:make({...chosen,quay:gate.osprey.quay},stats),
   Cursor:make({...gate.osprey,quay:chosen.quay},stats)}
 // Use only the last available leaders, ranked by survival across generations.
 const scores=new Map()
 for(const [i,{players:pool,ranking}] of locked.entries()){
   for(const [place,q] of ranking.slice(0,5).entries()){
     const p=pool[q.id],key=JSON.stringify(p),item=scores.get(key)??{name:'L'+i+'-'+place,p,s:0}
     item.s+=5-place;scores.set(key,item)
   }
 }
 for(const item of [...scores.values()].sort((a,b)=>b.s-a.s).slice(0,5))players[item.name]=item.p
 return players
}
export async function promote(){
 const locked=read(file('locked')).rounds.slice(6,18)
 assert.equal(locked.length,12)
 const players=entries(read(file('branch')),read(file('pick')),locked)
 const data=await run('promote',players,1673000000,16,1200,spread,modes)
 const ranking=rank(data,players)
 const selected=players[ranking.find(q=>players[q.id].kitehawk).id]
 console.log(ranking.map(q=>[q.id,q.points,q.fitness]))
 save(file('promote'),{players,data,ranking,selected})
}
if(import.meta.main)await promote()
