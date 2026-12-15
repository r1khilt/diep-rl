import {withPool} from '../season4/pool.js'
import {read,save,count} from '../season6/common.js'
import {legal,types,preset,build} from './builds.js'
const tempo=read('models/tempo.json')
const roster=legal.map(tank=>({build:preset(tank),pilot:{}}))
for(const tank of [2,12,14,23,24,25,29,39,42,49,52,55]){
  for(const stats of [[5,7,7,7,7,0,0,0],[7,7,7,7,0,3,2,0],[7,7,7,7,3,2,0,0]])
    roster.push({build:build(tank,stats),pilot:{}})
}
for(const tank of [23,24,49])roster.push({build:build(tank,[7,7,0,0,0,7,7,5]),pilot:{gap:0,early:0,drive:3,chase:1.6,orbit:0,avoid:.12,retreat:0}})
const n=Number(process.argv[2]||12)
await withPool(async(play,usage)=>{
 const rows=[]
 for(let i=0;i<roster.length;i+=6){
   const batch=roster.slice(i,i+6)
   const games=await play(batch.flatMap(w=>Array.from({length:n},(_,k)=>({
     kind:'endgame',policies:[w,tempo],seed:21000000+(k>>1),seat:k%2,limit:1500}))))
   batch.forEach((w,j)=>{
     const g=games.slice(j*n,(j+1)*n)
     const name=types[w.build.tank].name
     const score=g.reduce((s,x)=>s+3*x.result+(x.hp[0]/(138+w.build.stats[6]*20)-x.hp[1]/138),0)/n
     rows.push({name,policy:w,score,...count(g),games:g.map(({seed,seat,ticks,hp,result,timeout})=>[seed,seat,ticks,...hp,result,timeout])})
   })
   console.log(usage.jobs,usage.ticks,Math.round(usage.ms/1000),'s',rows.toSorted((a,b)=>b.score-a.score).slice(0,3).map(r=>[r.name,r.policy.build.stats.join(''),r.w,r.l,r.d]))
   save('runs/s7/screen.json',{usage,rows})
 }
},16)
