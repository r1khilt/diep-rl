import {game,names,pair,modes8} from './games.js'
import {save,count} from '../../season6/common.js'
const p={turn:.5,arc:.5,lead:1,extra:2,self:.9,base:1,range:140,slide:0,period:40,cut:1,follow:1,move:true,center:1.2}
const rows=[]
for(const id of names)for(const mode of modes8){
 const sample=Array.from({length:3},(_,i)=>pair(1620005000+rows.length+i,id,mode)).flat().map(q=>game(q,{[id]:p}))
 console.log(id,mode,count(sample),sample.map(g=>g.kind?.[0]??'-').join(''))
 rows.push(...sample);save('runs/s7/updraft-probe.json',rows)
}
