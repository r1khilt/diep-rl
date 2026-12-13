import {withPool} from '../season4/pool.js'
import {fixed,save,report,count} from './common.js'
const games=[]
await withPool(async(play,usage)=>{
  for (const [model,tempo] of Object.entries({Prior:{},Direct:{outer:0,inner:0},Rush:{distance:88,push:2.7,evasion:.25},Orbit:{spin:1.2,distance:330}})){
    const batch=await play(Array.from({length:16},(_,i)=>({kind:'endgame',seed:7600050+(i>>1),seat:i%2,policies:[{tempo},fixed.Vanguard],limit:1000})))
    games.push(...batch.map(g=>({...g,model})))
    console.log(model,count(batch),...([0,1].map(k=>Math.round(batch.reduce((s,g)=>s+g.hurt[k],0)/batch.length))),Math.round(usage.ticks*1000/usage.ms),'ticks/s')
    report('Pilot',usage,{target:64})
    save('dashboard/s6-pilot.json',games)
  }
},5)
report('Pilot complete',{...count(games),workers:0,jobs:games.length})
