import {save} from '../../season6/common.js'
import {probe} from './teacher.js'
import {fit} from './tree.js'
const samples=[],ledger={}
const modes=['burst','sampled','near','half','short','jitter','uneven','loss']
for(const [i,k] of modes.entries()){
 const totals=ledger[k]={games:0,ticks:0,labels:0,commands:0,visible:0}
 for(let j=0;j<8;j++)for(const seat of [0,1]){
  const trial=probe(k,2142010000+i*100+j,seat)
  totals.games++;totals.ticks+=trial.ticks;totals.commands+=trial.issued;totals.visible+=trial.observed
  const pairs=new Map()
  for(const row of trial.rows){
   totals.labels++
   for(const q of row.list){
    if(!pairs.has(q.a))pairs.set(q.a,{x:q.a.context,y:[]})
    pairs.get(q.a).y.push((q.h-2)*2+Number(q!==row.winner))
   }
  }
  samples.push(...pairs.values())
 }
 console.log(k,totals)
}
save('season7/kittiwake/teacher.json',{ledger,rows:samples.length})
save('season7/kittiwake/tree.json',fit(samples))
