import {pair,field,game} from './games.js'
import {config} from './evaluate.js'
import {save} from '../../season6/common.js'
const rows=[],model=config(0)
let seed=1709700000
for(const enemy of Object.keys(field)){
 if(["32"].includes(enemy))continue
 for(const mode of ["center","burst","sampled","uneven","half"]){
   for(const q of pair(seed++,enemy,mode)){
     const r=game(q,model)
     rows.push([enemy,mode,r.seed,r.seat,r.kind,r.ticks])
   }
 }
}
seed=1709710000
for(const mode of ['center','open','physics','short','sampled','half','burst','uneven']){
 for(let i=0;i<12;i++)for(const q of pair(seed++,"44",mode)){
   const r=game(q,model)
   rows.push([q.enemy,q.mode,q.seed,q.seat,r.kind,r.ticks])
 }
}
const result={games:rows.length,ticks:rows.reduce((s,r)=>s+r[5],0),flags:rows.filter(q=>q[4]),rows}
console.log(result.games,result.ticks,result.flags)
save('runs/s7/thicket-guard.json',result)
