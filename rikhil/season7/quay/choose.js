import {pool,schedule,Formation,Helm,Harbor,verify} from './panel.js'
import {read} from '../../season6/common.js'
import {experiment,crossfire} from './balanced.js'
import {quay} from './index.js'
verify()
const [path='season7/quay/balanced-trial.json',s='925220000',k='4']=process.argv.slice(2)
const {history}=read(path),n=+k,seed=+s
const pilots={Formation,Quay:read('season7/quay/local.json')}
const {results}=read('season7/quay/probe.json')
for(const id of ['PulseB','Pulse','Distant','Sweep']){
  const {player}=results[id]
  pilots[id]=quay(player.build.stats,{...player.quay,timing:{delay:4,window:1}})
}
pilots.Wide=quay([4,7,7,7,7,0,1,0],crossfire(199,250,{avoid:1.5,pulse:130}))
const top=Array.from(new Set(history.map(r=>JSON.stringify(r.elite[0])))).map(x=>JSON.parse(x))
for(const [i,p] of top.slice(-3).entries())pilots['trial'+i]=p
const modes=['standard','arena','open','physics']
await pool(async(play,usage)=>{
  const jobs=schedule({Helm,Harbor},modes,seed,n)
  const results=[]
  for(const [id,player] of Object.entries(pilots)){
    const {rows}=await play({rows:player},jobs)
    const stats=experiment.grade(rows)
    const wins=modes.map(m=>rows.filter(g=>g.condition===m&&g.result===1).length)
    results.push({id,player,stats,wins})
    console.error(id,stats.w,stats.l,stats.d,wins,stats.helm,stats.harbor,stats.fitness)
  }
  results.sort((a,b)=>b.stats.fitness-a.stats.fitness)
  console.log(JSON.stringify({modes,seed,n,usage,results,best:results[0].player}))
})
