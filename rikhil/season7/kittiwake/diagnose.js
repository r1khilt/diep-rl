import {save,read} from '../../season6/common.js'
import {probe} from './teacher.js'
import {predict} from './tree.js'
import {slots} from '../drift/filter.js'
const tree=read('season7/kittiwake/tree.json')
const totals={}
for(const [i,k] of ['burst','sampled','jitter','uneven','short','half','near','loss','sparse','faster','slower'].entries()){
 const stat=totals[k]={games:0,ticks:0,n:0,Tree:0,Drift:0,Fixed:0,covered:0}
 for(let j=0;j<5;j++)for(const seat of [0,1]){
   const p=probe(k,2142020000+i*100+j,seat,640,true)
   stat.games++;stat.ticks+=p.ticks
   for(const {winner:{a,h},group} of p.rows){
    const qs=slots({c:a.c,t:a.local,mass:a.mass},{sharp:1,center:1})
    const weights=predict(tree,a.context)
    const top=fn=>qs.reduce((x,y)=>fn(y)>fn(x)?y:x)
    stat.n++
    stat.covered+=Number(qs.some(q=>q.g===group&&q.h===h))
    stat.Drift+=Number(qs[0].g===group)
    stat.Fixed+=Number(top(q=>-Math.abs(q.h-5)).g===group)
    stat.Tree+=Number(top(q=>weights[q.h-2]).g===group)
   }
 }
 console.log(k,stat)
}
save('season7/kittiwake/diagnose.json',totals)
