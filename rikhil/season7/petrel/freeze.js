import {read,save} from '../../season6/common.js'
import {file} from './game.js'
import assert from 'node:assert/strict'
const examples=read(file('phase-rows'))
const groups=Object.groupBy(examples,r=>r.Align.offset)
const score=(rows,id)=>rows.reduce((v,r)=>v+(1+r[id].result)/2,0)
const grid=[]
for(const fixedUntil of [0,3,5,7,9]){
 let points=0
 for(const [key,rows] of Object.entries(groups)){
   const use=key%2?(+key<=fixedUntil?'Align':'Frozen'):'Vortex'
   points+=score(rows,use)
 }
 grid.push({fixedUntil,points})
}
const {fixedUntil}=grid.sort((a,b)=>b.points-a.points)[0]
const model={align:true,odd:true,stable:6,maxOffset:11,fixedUntil}
save(file('rank'),grid)
save(file('model'),model)
console.log(grid,model)
