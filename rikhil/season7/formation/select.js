// Select a finalist on fresh starts against training opponents only.
import {read,save} from '../../season6/common.js'
import {formation} from './index.js'
import {grade} from './evolve.js'
import {pool,training,modes,validate} from './matches.js'
const [name='formation-choice',file='runs/s7/formation-fit.json',s='883000000',n='3',mix=modes.join(',')]=process.argv.slice(2)
const data=read(file),seed=+s,count=+n,conditions=mix.split(',')
const players={Aim:formation(undefined,{steer:false}),Champion:data.elite[0]}
const seen=new Set(Object.values(players).map(p=>JSON.stringify(p)))
for(const [i,p] of [...data.elite.slice(1),...data.archive.toReversed()].entries()){
  if(players['Alt'+i]||seen.has(JSON.stringify(p)))continue
  seen.add(JSON.stringify(p))
  players['Alt'+i]=p
  if(seen.size>=6)break
}
const jobs=[]
const others=Object.keys(training).filter(k=>k!=='Kestrel')
for(let j=0;j<count;j++)for(const [i,condition] of conditions.entries()){
  const k=j*conditions.length+i
  for(const enemy of ['Kestrel',others[k%others.length]])
    for(const seat of [0,1])jobs.push({enemy,condition,seed:seed+k,seat,limit:1500})
}
validate(name,seed,count*conditions.length)
await pool(training,conditions,async(play,usage)=>{
  const games=await play(Object.values(players),jobs)
  const ranks=Object.keys(players).map((id,i)=>({id,...grade(games[i])})).sort((a,b)=>b.fitness-a.fitness)
  console.table(ranks.map(({id,w,l,d,home,away,counter,field,fitness})=>({id,w,l,d,home,away,counter,field,fitness})))
  save('runs/s7/'+name+'.json',{file,seed,count,conditions,players,jobs,usage,games,ranks})
  save('runs/s7/'+name+'-best.json',players[ranks[0].id])
})
