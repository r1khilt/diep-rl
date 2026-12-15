import {duel} from './study.js'
import {primary,feeds,schedule,save} from './setup.js'
export const extra=schedule(1797902000,1,feeds,primary)
export const variants=[0,7,8,9,11]
if(import.meta.main){
  const rows=[]
  for(const task of extra){
    rows.push([task,variants.map(fixed=>duel(task,primary[task.enemy],{fixed}))])
    if(rows.length%8===0){
      save('extra',rows)
      console.log(rows.length,variants.map((_,i)=>[1,0,-1].map(v=>rows.filter(r=>r[1][i][0]===v).length)))
    }
  }
}
