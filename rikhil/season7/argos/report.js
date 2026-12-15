import {read} from '../../season6/common.js'
import {interval} from '../stats.js'
const rows=read('season7/argos/test.json')
for(const name of ['All',...new Set(rows.map(r=>r.name))]){
 const group=rows.filter(r=>name==='All'||r.name===name)
 const games=j=>group.map(({name:enemy,condition,seed,seat,out})=>({seed,seat,condition,enemy,result:out[j][0]}))
 console.log(name,group[0].out.map((_,j)=>[1,-1,0].map(v=>games(j).filter(q=>q.result===v).length)),
 interval(games(1),games(0),4000,1798999900))
}
const times=read('season7/argos/cost.json')
for(const k of [0,1]){
 const v=times.filter(t=>t.k===k).map(t=>t.us/t.n).sort((a,b)=>a-b)
 console.log(k,(v[14]+v[15])/2)
}
