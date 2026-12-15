import {pilots,opponents,allowed} from './roster.js'
import {withPool} from '../../season4/pool.js'
import {pairs,summarize,hp} from '../league.js'
const seed=1250000000,n=6,limit=790
allowed(seed,n)
await withPool(async(play,usage)=>{
  const results={}
  for(const [id,p] of Object.entries(pilots)){
    const q=opponents.Tidal
    const games=await play(pairs(p,q,seed,n,'standard',limit))
    const margin=games.reduce((s,r)=>s+r.hp[0]/hp(p)-r.hp[1]/hp(q),0)/games.length
    const stats=summarize(games)
    results[id]={stats,margin,records:games.map(r=>[r.result,r.ticks,...r.hp])}
    console.error(id,stats.w,stats.l,stats.d,margin)
  }
  console.log(JSON.stringify({seed,n,limit,usage,results}))
},3)
