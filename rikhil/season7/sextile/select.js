import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {targets,run,file} from './games.js'
import {rank,variant} from './search.js'
import {lineup} from './sensitivity.js'
export const record=k=>read('season7/sextile/'+k+'.json')
export function candidates(collection){
 const seen=new Set(),out=[]
 for(const {shard,rounds} of collection){
   assert.equal(rounds.length,10)
   const table=new Map()
   for(const [i,{data,ranking}] of rounds.entries()){
     assert.deepEqual(rank(data),ranking)
     assert.equal(data.config.seed,1771000000+100000*shard+1000*i)
     for(const [place,{id}] of ranking.slice(0,6).entries()){
       const p=data.players[id],key=JSON.stringify(p)
       const row=table.get(key)??{name:'G'+shard+'R'+i+id,p,weight:0}
       row.weight+=6-place;table.set(key,row)
     }
   }
   for(const q of [...table.values()].sort((a,b)=>b.weight-a.weight)){
     const key=JSON.stringify(q.p)
     if(seen.has(key))continue
     seen.add(key);out.push(q);break
   }
 }
 return Object.fromEntries(out.map(q=>[q.name,q.p]))
}
export function pool(collection,test){
 const players={Windrose:null,React:lineup.React,Danger:lineup.Danger,Lateral:lineup.Lateral}
 for(const q of rank(test).filter(x=>test.players[x.id]?.robust).slice(0,2))players[q.id]=test.players[q.id]
 const keys=new Set(Object.values(players).map(q=>JSON.stringify(q)))
 for(const [id,p] of Object.entries(candidates(collection)))if(!keys.has(JSON.stringify(p)))players[id]=p
 return players
}
export function select(){
 const search=Array.from({length:15},(_,i)=>read(file('search-'+i)))
 const players=pool(search,read(file('sensitivity')))
 // Split the archive by shard number for easy review.
 save(file('first'),search.slice(1,8))
 save(file('second'),search.slice(8))
 const bench={Rocketeer:targets.Rocketeer,A:variant(1776000000),B:variant(1776000001)}
 run('select',players,bench,1775000000,['jitter','burst','loss','uneven','near','center'],4,1500)
}
export function confirm(){
 const stage=read(file('select'))
 const players={Windrose:null}
 for(const q of rank(stage).filter(q=>q.id!=='Windrose').slice(0,3))players[q.id]=stage.players[q.id]
 const bench={Rocketeer:targets.Rocketeer,A:variant(1776000010),B:variant(1776000011),C:variant(1776000012)}
 const data=run('confirm',players,bench,1775100000,['jitter','burst','loss','uneven','half','open','sampled','short'],6,1500)
 const ranking=rank(data)
 const winner=ranking.find(q=>q.id!=='Windrose')
 save(file('local'),players[winner.id])
 console.log(ranking)
}
if(import.meta.main){select();confirm()}
