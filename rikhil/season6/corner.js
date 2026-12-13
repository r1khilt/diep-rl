import {quiet,tempo,trap,stats} from './quiet.js'
import {save} from './common.js'
const p={...trap,horizon:{corner:true}}
save('models/corner.json',p)
const panels={}
for(const [label,a,b,n] of [['Corner vs Tempo',p,tempo,64],['Trap vs Tempo',trap,tempo,64],['Corner mirror',p,p,32],['Trap mirror',trap,trap,32]]){
 const jobs=Array.from({length:n},(_,i)=>({policies:[a,b],seat:a===b?0:i%2,seed:15300000+(a===b?i:i>>1),limit:1500}))
 await quiet(jobs,rows=>{
  panels[label]={...stats(rows),rows}
  save('dashboard/s6-corner.json',{panels,updated:Date.now(),stage:'Testing'})
 })
}
save('dashboard/s6-corner.json',{panels,updated:Date.now(),stage:'Complete'})
