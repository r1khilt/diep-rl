import {withPool} from '../../season4/pool.js'
import {read} from '../../season6/common.js'
import {Squall,evaluate,describe} from './arena.js'
import {Flank} from './lock.js'
import {Quay} from './box.js'
const Direct=read('season7/flank/direct.json')
const seed=1031200000,limit=1500,n=10,modes=['standard','danny']
await withPool(async(play,usage)=>{
  const results={}
  for(const [id,rival] of Object.entries({Quay,Squall})){
    const table=await evaluate(play,{Flank,Direct},seed,n,limit,modes,{[id]:rival})
    const rows=name=>table.find(r=>r.id===name).rows
    const a=rows('Flank'),b=rows('Direct')
    const changed=a.filter((r,i)=>r.ticks!==b[i].ticks||r.result!==b[i].result||r.hp.some((v,j)=>v!==b[i].hp[j])).length
    results[id]={changed,Flank:describe(a),Direct:describe(b,a),outcomes:{Flank:a.map(g=>g.result),Direct:b.map(g=>g.result)}}
    console.error(id,changed,results[id].Flank.total,results[id].Direct.total)
  }
  console.log(JSON.stringify({seed,n,limit,modes,usage,results}))
},3)
