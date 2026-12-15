import {game,Zenith,familiar,modes,write} from './setup.js'
import {createAgent} from '../../season4/agents.js'
import {createEddyline} from './playable.js'
const times=[]
let seed=2009590000
for(const mode of modes)for(const [enemy,rival] of Object.entries(familiar)){
 let width
 const frames=[]
 game(Zenith,rival,{seed,seat:seed%2,mode},(base,side)=>{
   width=side
   return f=>{frames.push(f);return base(f)}
 })
 for(let i=0;i<6;i++)for(const arm of i%2?[1,0]:[0,1]){
   const bot=arm?createEddyline(Zenith,width,createAgent):createAgent(Zenith,width)
   const cpu=process.cpuUsage()
   for(const f of frames)bot(f)
   const {user,system}=process.cpuUsage(cpu)
   if(i)times.push({seed,mode,enemy,n:frames.length,arm,us:user+system})
 }
 seed++
}
write('cost',times)
for(const arm of [0,1]){
 const rows=times.filter(r=>r.arm===arm)
 const v=rows.map(r=>r.us/r.n).sort((a,b)=>a-b)
 console.log(arm,rows.reduce((s,r)=>s+r.n,0)/5,(v[49]+v[50])/2)
}
