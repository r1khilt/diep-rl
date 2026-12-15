import {read} from '../../season6/common.js'
import {interval} from '../stats.js'
export function summary(rows,i){
 const games=j=>rows.map(({job,out})=>({...job,condition:job.enemy+'/'+job.mode,result:out[j][0]}))
 const a=games(i),b=games(0)
 const score=x=>x.reduce((s,r)=>s+(r.result+1)/2,0)/x.length
 const tally=x=>[1,-1,0].map(k=>x.filter(r=>r.result===k).length)
 const {lo,hi}=interval(a,b,4000,1792729999)
 const pct=x=>Math.round(1e4*x)/100
 return {n:a.length,control:tally(b),ray:tally(a),acted:rows.filter(r=>r.out[i][2]>0&&(!r.largeOnly||['open','clean'].includes(r.job.mode))).length,
   scores:[pct(score(b)),pct(score(a))],delta:[pct(score(a)-score(b)),pct(lo),pct(hi)]}
}
if(import.meta.main)for(const id of process.argv.slice(2)){
 const {rows,arms}=read('season7/ray/'+id+'.json')
 if(arms[1]?.minSide===3900)for(const r of rows)r.largeOnly=true
 const enemies=[...new Set(rows.map(r=>r.job.enemy))]
 const modes=[...new Set(rows.map(r=>r.job.mode))]
 console.log(id,rows.length,arms.length)
 for(const name of ['All','Large',...enemies,...modes]){
   const part=rows.filter(({job})=>name==='All'||name==='Large'&&['clean','open'].includes(job.mode)||[job.mode,job.enemy].includes(name))
   console.log(name,arms.length===2?JSON.stringify(summary(part,1)):arms.map((_,i)=>part.reduce((s,r)=>s+r.out[i][0],0)))
 }
}
