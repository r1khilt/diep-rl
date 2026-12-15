import {read} from '../../season6/common.js'
import {withPool} from '../../season4/pool.js'
import {opening} from '../wild/field.js'
import {pairs,summarize,hp} from '../league.js'
const Tidal=read('models/tidal.json')
const seed=1030010000,n=6,limit=1000
await withPool(async(play,usage)=>{
  const results=[]
  for(const tank of [39,43]){
    const base=opening(tank,tank===39?0:2)
    for(const move of [0,5]){
      for(const gap of [260,500,760]){
        const player={build:opening(tank,move?0:2).build,wild:{...base.wild,gap,vertical:0,strafe:0,orbit:1.7,lead:.8}}
        const rows=await play(pairs(player,Tidal,seed,n,'standard',limit))
        const stats=summarize(rows)
        const health=rows.reduce((a,r)=>a+r.hp[0]/hp(player)-r.hp[1]/hp(Tidal),0)/rows.length
        results.push({tank,move,gap,player,stats,health})
        console.error(tank,move,gap,stats.w,stats.l,stats.d,Math.round(100*health))
      }
    }
  }
  console.log(JSON.stringify({seed,n,limit,usage,results}))
},3)
