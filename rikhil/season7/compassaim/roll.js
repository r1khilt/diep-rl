import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {rng} from '../../sim/engine.js'
import {mutate} from '../wild/shards.js'
import {familyOf} from '../wild/field.js'
import {phases,jobs,collect} from './engine.js'
export * from './engine.js'
const wave=read('season7/wild/first-wave.json').roster
export function opponent(id,phase,i,rep){
 if(phase==='train'&&i%3===0)return wave[id]
 const seed=1499000000+rep*100000+phases[phase]*30000+id*1000+(phase==='train'?i%900:0)
 return mutate(wave[id],familyOf(id),rng(seed),phase==='train'?.65:phase==='dev'?.8:1.05)
}
export const path=(phase,rep,part)=>'runs/s7/compassaim-'+phase+'-'+rep+'-'+part+'.json'
if(import.meta.main){
 const [phase,r,n,p,s,l]=process.argv.slice(2)
 const rep=+r,part=+p,parts=+s,limit=+l
 assert.ok(Number.isInteger(limit)&&limit>0&&limit<=1500)
 const plan=jobs(phase,rep,+n,part,parts)
 const rows=[]
 let games=0,ticks=0,active=0
 for(const q of plan){
   const row=collect(q,opponent(q.id,phase,q.i,rep),limit)
   rows.push(row)
   games+=row.rows.length;ticks+=row.rows.reduce((s,r)=>s+r[1],0)
   if(row.x)active++
   if(rows.length%48===0||rows.length===plan.length){
     save(path(phase,rep,part),{phase,rep,part,parts,n:+n,limit,rows,games,ticks,active})
     console.log(phase,part,rows.length,games,ticks,active)
   }
 }
}
