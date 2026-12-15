import {pair,field,game} from './games.js'
import {config} from './evaluate.js'
import {save} from '../../season6/common.js'
const rows=[],model=config(1)
let seed=1659700000
for(const enemy of Object.keys(field)){
 if(['19','28'].includes(enemy))continue
 for(const mode of ["center","burst","sampled","uneven","half"]){
   for(const q of pair(seed++,enemy,mode)){
     const r=game(q,model)
     rows.push([enemy,mode,r.seed,r.seat,r.kind,r.ticks])
   }
 }
}
seed=1659710000
for(const mode of ['center','open','physics','short','sampled','half','burst','uneven']){
 for(let i=0;i<12;i++)for(const q of pair(seed++,"54",mode)){
   const r=game(q,model)
   rows.push([q.enemy,q.mode,q.seed,q.seat,r.kind,r.ticks])
 }
}
const result={games:rows.length,ticks:rows.reduce((s,r)=>s+r[5],0),flags:rows.filter(q=>q[4]),rows}
console.log(result.games,result.ticks,result.flags)
save('runs/s7/starling-strict.json',result)
