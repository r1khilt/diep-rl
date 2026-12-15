import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {play} from './games.js'
import {players} from './evaluate.js'

// Repeat the original broad screen as a detector audit. Preserve every
// earlier outcome and check exact terminal parity on inactive games.
export async function repeat(c,fit){
 const screen=read('season7/glint/screen.json')
 const roster=read('season7/glint/roster.json')
 const {Aim}=players(c,fit)
 const jobs=screen.records.map(({enemy,condition,seat,seed})=>({actor:'Aim',enemy,condition,seat,seed}))
 const results=[],changed=[],counts={}
 const usage=await play({Aim},roster,screen.limit,jobs,(g,i)=>{
   const b=screen.records[i]
   if(!g.sample.changed)for(const k of ['ticks','hp','result'])assert.deepEqual(g[k],b[k])
   results[i]=g.result
   changed[i]=g.sample.changed
   const q=counts[b.enemy]??={games:0,engaged:0,points:0,pilot:0}
   q.games++;q.engaged+=Number(g.sample.changed>0)
   q.points+=(g.result+1)/2;q.pilot+=(b.result+1)/2
 })
 return {results,changed,counts,usage,hash:fit.hash}
}
if(import.meta.main){
 const data=await repeat(read(process.argv[2]),read(process.argv[3]))
 save('runs/s7/glint-repeat.json',data)
 console.log(Object.entries(data.counts).filter(([k,v])=>v.engaged))
}
