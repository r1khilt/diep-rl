import {read} from '../../season6/common.js'
import {interval} from '../stats.js'
export function summarize(rows,j=1){
 const games=k=>rows.map(({job,out})=>({...job,condition:job.enemy+'_'+job.mode,result:out[k][0]}))
 const a=games(j),b=games(0),counts=g=>[1,-1,0].map(v=>g.filter(r=>r.result===v).length)
 const score=g=>100*g.reduce((s,r)=>s+(1+r.result)/2,0)/g.length
 const f=x=>+x.toFixed(3)
 const {mean,lo,hi}=interval(a,b,4000,2009599981)
 return {n:a.length,control:counts(b),candidate:counts(a),score:[f(score(b)),f(score(a))],
   change:[mean,lo,hi].map(v=>f(100*v)),active:rows.filter(r=>r.out[j][2]>0).length}
}
if(import.meta.main)for(const id of process.argv.slice(2)){
 const {arms,rows}=read('season7/eddyline/'+id+'.json')
 const names=[...new Set(rows.flatMap(r=>[r.job.enemy,r.job.mode]))]
 for(const name of ['All',...names]){
   const group=rows.filter(r=>name==='All'||r.job.mode===name||r.job.enemy===name)
   console.log(id,name,arms.length===2?JSON.stringify(summarize(group)):arms.map((_,i)=>group.reduce((s,r)=>s+r.out[i][0],0)))
 }
}
