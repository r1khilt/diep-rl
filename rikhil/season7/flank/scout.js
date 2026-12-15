import {read} from '../../season6/common.js'
import {withPool} from '../../season4/pool.js'
import {opening} from '../wild/field.js'
import {types} from '../builds.js'
import {pairs,summarize,hp} from '../league.js'
const Tidal=read('models/tidal.json')
const seed=1030000000,n=3,limit=790
await withPool(async(play,usage)=>{
  const results=[]
  for(const tank of [43,14,2,24,28,19,39,48,5,29,23,17]){
    const enemy=Tidal
    for(const i of [0,1,2]){
      const player=opening(tank,i)
      const rows=await play(pairs(player,enemy,seed,n,tank===17?'danny':'standard',limit))
      const stats=summarize(rows)
      const damage=rows.reduce((a,r)=>a+r.hurt[0],0)/rows.length
      const health=rows.reduce((a,r)=>a+r.hp[0]/hp(player)-r.hp[1]/hp(enemy),0)/rows.length
      results.push({tank,i,stats,damage,health})
      console.error(types[tank].name,i,stats.w,stats.l,stats.d,Math.round(damage),Math.round(100*health))
    }
  }
  console.log(JSON.stringify({seed,n,limit,usage,results}))
},3)
