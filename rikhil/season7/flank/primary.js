import {withPool} from '../../season4/pool.js'
import {read} from '../../season6/common.js'
import {Squall,Tempest,Tidal,evaluate,describe} from './arena.js'
const Flank=read('season7/flank/local.json')
const seed=1030400000,n=32,limit=1500,modes=['standard','danny']
const compact=r=>({seed:r.seed,seat:r.seat,condition:r.condition,result:r.result,ticks:r.ticks,hp:r.hp})
await withPool(async(play,usage)=>{
  const [a]=await evaluate(play,{Flank},seed,n,limit,modes,{Squall})
  const result={seed,n,limit,modes,usage,stats:describe(a.rows),rows:a.rows.map(compact)}
  console.error(result.stats)
  const checks={}
  for(const [name,p] of Object.entries({Tidal,Tempest})){
    const [b]=await evaluate(play,{Flank},seed,n,limit,modes,{[name]:p})
    const rows=b.rows.map(compact)
    const mismatch=rows.filter((r,i)=>JSON.stringify(r)!==JSON.stringify(result.rows[i]))
    checks[name]={stats:describe(b.rows),mismatch}
    console.error(name,'different',mismatch.length)
  }
  console.log(JSON.stringify({...result,checks}))
},3)
