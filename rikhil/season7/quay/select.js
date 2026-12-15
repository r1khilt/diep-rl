import {pool,schedule,Formation,Helm,verify} from './panel.js'
import {read} from '../../season6/common.js'
import {quay} from './index.js'
import {grade} from './train.js'
verify()
const [path='season7/quay/trial.json',s='925170000',k='7']=process.argv.slice(2)
const {history}=read(path),n=+k,seed=+s
const top=Array.from(new Set(history.map(r=>JSON.stringify(r.elite[0])))).map(x=>JSON.parse(x))
const pilots={Formation,Quay:quay(),Quick:quay([6,7,7,7,4,0,2,0],{depth:111,flank:122,brake:8}),
  Shield:quay([0,7,7,7,5,0,7,0],{depth:111,flank:122,brake:8})}
for(const [i,p] of top.slice(-4).entries())pilots['trial'+i]=p
const modes=['standard','arena','open','physics']
await pool(async(play,usage)=>{
  const jobs=schedule({Helm},modes,seed,n)
  const results=[]
  for(const [id,player] of Object.entries(pilots)){
    const {rows}=await play({rows:player},jobs)
    const stats=grade(rows)
    const wins=modes.map(m=>rows.filter(g=>g.condition===m&&g.result===1).length)
    results.push({id,player,stats,wins})
    console.error(id,stats.w,stats.l,stats.d,wins,stats.fitness)
  }
  results.sort((a,b)=>b.stats.fitness-a.stats.fitness)
  console.log(JSON.stringify({modes,seed,n,usage,results,best:results[0].player}))
})
