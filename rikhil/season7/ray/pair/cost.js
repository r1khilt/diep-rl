import {train,transfer,game,Strand,write} from '../setup.js'
import {createAgent} from '../../../season4/agents.js'
import {paired} from './index.js'
import local from './local.json' with {type:'json'}
const times=[]
for(let i=0;i<20;i++){
 const tape=[],seed=1792729100+i,mode=['center','arena','open','physics','clean'][i%5]
 let width
 const actor=[train.School,train.Champion,train.League,transfer.Kitehawk][Math.floor(i/5)]
 game(Strand,actor,{seed,seat:i%2,mode},(pilot,side)=>{
   width=side
   return f=>{tape.push(f);return pilot(f)}
 })
 for(let j=0;j<6;j++)for(const arm of j%2?[0,1]:[1,0]){
   const pilot=createAgent(Strand,width)
   const bot=arm?paired(local,pilot):pilot
   const cpu=process.cpuUsage()
   for(const f of tape)bot(f)
   const {user,system}=process.cpuUsage(cpu)
   if(j)times.push({seed,mode,arm,n:tape.length,us:user+system,changed:bot.usage?.()??0})
 }
}
write('pair/cost',times)
for(const subset of ['all','large'])for(const arm of [0,1]){
 const rows=times.filter(t=>t.arm===arm&&(subset==='all'||['open','clean'].includes(t.mode)))
 const v=rows.map(r=>r.us/r.n).sort((a,b)=>a-b)
 console.log(subset,arm,rows.reduce((s,r)=>s+r.n,0)/5,(v[v.length/2-1]+v[v.length/2])/2)
}
