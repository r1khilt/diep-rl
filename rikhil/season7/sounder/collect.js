import assert from 'node:assert/strict'
import {save} from '../../season6/common.js'
import {path,training,play} from './game.js'
import {cohort} from './panel.js'
import {visible,detector} from './signal.js'
const rows=[]
for(const job of cohort(training,1795010000,24)){
 const tape={frames:[]}
 const g=play(job,training,null,tape)
 const observe=detector(tape.side),prefix=[]
 let body
 for(const f of tape.frames){
   const b=visible(f)
   if(b){
     body={x:f.gridX+b.x,y:f.gridY+b.y,t:f.tick}
     break
   }
   const s=observe(f)
   if(s)prefix.push(s)
 }
 assert.ok(!body||body.t>0)
 const samples=[]
 if(body)for(const {l,a,x,y,sign} of prefix){
   // Do not use a future frame outside a short forecasting window.
   if(body.t-l.t>64)continue
   samples.push([a,body.x-l.x-x,sign*(body.y-l.y-y),l.t])
 }
 rows.push({...job,...g,at:body?.t??null,offers:prefix.length,samples})
 if(rows.length%32===0){
   save(path('train'),rows)
   console.log(rows.length,rows.filter(r=>r.offers).length,rows.reduce((v,r)=>v+r.samples.length,0))
 }
}
