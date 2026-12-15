import assert from 'node:assert/strict'
import {save,read} from '../../season6/common.js'
import {run} from './run.js'
import {make,spread,refs} from './open.js'
import {players as probe} from './probe.js'
import {rank} from './evolve.js'
export const modes=['standard','open','arena','lag','physics']
export const file=k=>'runs/s7/kitehawk-'+k+'.json'
export function shortlist(rounds){
 const players={...refs}
 for(const k of ['Loose','Screen','Hatch'])players[k]=make({...probe[k].kitehawk,volley:3})
 for(const [id,reverse,dual,from,to] of [['Flip',.15,false,1,1500],['Twin',.12,true,1,1500],['Drive',.03,true,40,1500],['Seed',.25,true,1,64]]){
   const q=probe.Hatch.kitehawk
   players[id]=make({...q,squad:{...q.squad,reverse,dual},startGroup:from,stopGroup:to,volley:3})
 }
 const seen=new Set(Object.values(players).map(q=>JSON.stringify(q)))
 for(const [g,{players:pool,ranking}] of rounds.entries()){
   const best=pool[ranking[0].id]
   const key=JSON.stringify(best)
   if(!seen.has(key)){players['T'+g]=best;seen.add(key)}
 }
 return players
}
export async function pick(){
 const {rounds}=read(file('evolve'))
 assert.equal(rounds.length,20)
 const locked=read(file('locked')).rounds.slice(0,6)
 assert.equal(locked.length,6)
 const players=shortlist([...rounds,...locked])
 const data=await run('pick',players,1671000000,9,1200,spread,modes)
 const ranking=rank(data,players)
 const selected=players[ranking.find(q=>players[q.id].kitehawk).id]
 save(file('pick'),{data,players,ranking,selected})
 console.log(ranking.slice(0,5),selected)
}
if(import.meta.main)await pick()
