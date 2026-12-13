import {quiet,tempo,trap,stats} from './quiet.js'
import {read,save} from './common.js'
const file='dashboard/s6-pin.json'
const {history,winner}=read(file)
const p=read('models/inside.json'),pivot=read('models/pivot.json')
const panels={},stage='Testing'
const tests=[
 [winner+' vs Tempo',p,tempo,64],
 [winner+' mirror',p,p,32],
 ['Tempo mirror',tempo,tempo,32],
 [winner+' vs Trap',p,trap,32],
 ['Tempo vs Trap',tempo,trap,32],
 [winner+' vs Pivot',p,pivot,32],
 ['Tempo vs Pivot',tempo,pivot,32]]
for(const [label,a,b,n] of tests){
 const jobs=Array.from({length:n},(_,i)=>({policies:[a,b],seat:a===b?0:i%2,seed:15200000+(a===b?i:i>>1),limit:1500}))
 await quiet(jobs,rows=>{
  panels[label]={...stats(rows),rows}
  save(file,{history,winner,panels,updated:Date.now(),stage})
 })
}
save(file,{history,winner,panels,updated:Date.now(),stage:'Complete'})
