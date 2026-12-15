import {read} from '../../season6/common.js'
import {pool,compact,stats,log} from './pool.js'
import {model} from './roster.js'
import {jobs} from './select.js'
import {interval} from '../stats.js'
export const panels={
 primary:{seed:1300100000,n:32,conditions:['double','far','close'],enemies:['Quay']},
 stride:{seed:1300200000,n:24,conditions:['stride'],enemies:['Quay']},
 transfer:{seed:1300300000,n:8,conditions:['double','far','close','stride'],enemies:['Shield','Scaled','Citadel','Formation','Pincer']},
 stress:{seed:1300400000,n:6,conditions:['standard','open','queue','lag','burst'],enemies:['Quay','Scaled']}
}
export const limit=1500
const summary=(a,b)=>({base:stats(a),candidate:stats(b),delta:interval(b,a),
 identical:a.filter((r,i)=>r.ticks===b[i].ticks&&r.result===b[i].result&&r.hp.every((x,j)=>x===b[i].hp[j])).length})
export function compare(spec,a,b){
 const group=(keys,k)=>Object.fromEntries(keys.map(name=>[name,summary(a.filter(r=>r[k]===name),b.filter(r=>r[k]===name))]))
 const same={}
 for(const [j,enemy] of spec.enemies.entries())for(const other of spec.enemies.slice(j+1)){
   const left=[...a,...b].filter(r=>r.enemy===enemy),right=[...a,...b].filter(r=>r.enemy===other)
   same[enemy+'-'+other]=left.filter((r,i)=>r.ticks===right[i].ticks&&r.hp.every((v,j)=>v===right[i].hp[j])).length
 }
 return {...summary(a,b),byMode:group(spec.conditions,'condition'),byEnemy:group(spec.enemies,'enemy'),
   same,records:{base:compact(a),candidate:compact(b)}}
}
if(import.meta.main){
 const {selected,results}=read('season7/bastion/select.json')
 const p=results[selected].params
 if(process.argv[2]==='model')console.log(JSON.stringify(model(p)))
 else await pool(async(play,usage)=>{
  const results={}
  for(const [id,spec] of Object.entries(panels)){
    const schedule=jobs(spec,limit)
    const a=await play(null,schedule)
    log(id+' baseline',stats(a))
    const b=await play(p,schedule)
    log(id+' candidate',stats(b))
    results[id]=compare(spec,a,b)
    console.error(results[id].delta)
  }
  console.log(JSON.stringify({selected,limit,panels,usage,results}))
 })
}
