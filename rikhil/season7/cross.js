import {withPool} from '../season4/pool.js'
import {read,save} from '../season6/common.js'
import {pairs,brief,summarize,opponents,label} from './league.js'
const [name,filename,seed='24000000',n='8',limit='1500']=process.argv.slice(2)
const {players,bench,modes=['standard'],detail=false}=read(filename)
const roster=Object.entries(bench).map(([k,v])=>[k,typeof v==='string'?opponents[v]:v])
if(roster.some(([k,v])=>!v))throw Error('Unknown opponent')
const rows=[]
await withPool(async(play,usage)=>{
 for(const [id,p] of Object.entries(players)){
   const batches=modes.flatMap((m,i)=>roster.map(([enemy,w])=>({enemy,m,jobs:pairs(p,w,+seed+i*10000,+n,m,+limit)})))
   const games=await play(batches.flatMap(x=>x.jobs))
   batches.forEach(({enemy,m},j)=>{
     const results=games.slice(2*j*n,2*(j+1)*n)
     rows.push({id,enemy,m,...summarize(results),...(detail?{rows:results.map(brief)}:{})})
   })
   const {w,l,d,points}=summarize(games)
   console.log(id,label(p),w,l,d,points.toFixed(4),usage.jobs,usage.ticks)
   save('runs/s7/'+name+'.json',{seed:+seed,n:+n,limit:+limit,usage,rows})
 }
},Number(process.env.S4_MAX_WORKERS||5))
