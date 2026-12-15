import {save} from '../../season6/common.js'
import {summarize} from '../league.js'
import {formation} from './index.js'
import {baseline,training,pool,schedule,validate} from './matches.js'
const [name='formation-preview',s='880010000',n='2']=process.argv.slice(2)
const seed=+s,count=+n,conditions=['standard','native','settled']
validate(name,seed,count*conditions.length)
const players={
  Citadel:baseline,Form:formation(),Cover:formation(undefined,{cursor:false}),
  Aim:formation(undefined,{steer:false}),Runner:formation([5,7,7,7,7,0,0,0]),
  Fort:formation([0,7,7,7,7,2,3,0],{trust:2,press:.1,guard:0}),
  Split:formation([3,7,7,7,7,0,2,0],{press:.8,trust:.45,rim:2.5}),
  Edge:formation([4,7,7,7,7,0,1,0],{rim:4,range:930,stay:1.5,steer:true,cursor:false})
}
const jobs=schedule(seed,count,['Kestrel','Bolt','Snow'],conditions,1000)
await pool(training,conditions,async(play,usage)=>{
  const games=await play(Object.values(players),jobs)
  for(const [i,id] of Object.keys(players).entries()){
    const stats=summarize(games[i])
    console.log(id,stats.w,stats.l,stats.d,
      ...['Kestrel','Bolt','Snow',...conditions].map(k=>k+'='+summarize(games[i].filter(g=>g.condition===k||g.enemy===k)).points.toFixed(3)))
  }
  save('runs/s7/'+name+'.json',{players,jobs,games,usage})
  console.log(usage)
})
