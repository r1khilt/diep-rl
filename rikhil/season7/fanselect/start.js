import {read} from '../../season6/common.js'
import {withPool} from '../../season4/pool.js'
import {build} from '../builds.js'
import {pairs,summarize,hp} from '../league.js'
const seed=1210010000,n=4,limit=710
const rival=read('models/squall.json')
const profiles={
  wide:{gap:490,lead:.5,orbit:1.7,turn:32,margin:25,stack:1.05},
  quiet:{gap:330,lead:.38,orbit:.6,turn:54,margin:12,stack:1.04},
  press:{gap:100,lead:.63,orbit:.9,turn:21,margin:12,stack:.91,drive:2.3,avoid:2},
  direct:{gap:0,lead:.55,orbit:0,margin:6,drive:3,avoid:.3,stack:1},
  close:{gap:180,lead:.48,orbit:1.85,turn:30,margin:12,drive:2.8,avoid:5,stack:1.07},
  bait:{gap:420,lead:.3,orbit:2.5,turn:60,margin:18,drive:3,avoid:4,stack:1.12,extra:-1}
}
await withPool(async(play,usage)=>{
  const results=[]
  for(const move of [0,3,5])for(const [id,wild] of Object.entries(profiles)){
    const p={build:build(14,[move,7,7,7,7,Math.min(3,5-move),Math.max(0,2-move),0]),wild}
    const rows=await play(pairs(p,rival,seed,n,'standard',limit))
    const stats=summarize(rows)
    const hpMargin=rows.reduce((a,r)=>a+r.hp[0]/hp(p)-r.hp[1]/hp(rival),0)/rows.length
    const fitness=stats.points+.25*hpMargin
    results.push({move,id,p,stats,hpMargin,fitness})
    console.error(move,id,stats.w,stats.l,stats.d,Math.round(hpMargin*100))
  }
  results.sort((a,b)=>b.fitness-a.fitness)
  console.log(JSON.stringify({seed,n,limit,usage,results}))
},3)
