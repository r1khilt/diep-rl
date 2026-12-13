import {withPool} from '../season4/pool.js'
import {fixed,save,report,count} from './common.js'
const games=[]
await withPool(async(play,usage)=>{
  report('Baseline',usage,{target:48})
  for(const [name,w] of Object.entries(fixed)){
    const jobs=Array.from({length:12},(_,i)=>({kind:'endgame',seed:7600000+(i>>1),seat:i%2,policies:[fixed.Vanguard,w]}))
    const batch=await play(jobs)
    games.push(...batch.map(g=>({...g,opponent:name})))
    console.log(name,count(batch),Math.round(usage.ticks*1000/usage.ms),'ticks/s')
    save('dashboard/s6-baseline.json',games)
    report('Baseline',usage,{target:48})
  }
},5)
report('Baseline complete',{...count(games),workers:0,jobs:games.length})
