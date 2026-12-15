import assert from 'node:assert/strict'
import {duelWorker} from '../../../sim/episode.js'
import {options} from '../../../season6/duel.js'
import {save,read} from '../../../season6/common.js'
import {createAgent} from '../../../season4/agents.js'
import {Lumen} from '../../lumen/recipe.js'
import {actors} from '../../auriga/recipe.js'
import {trainingLines} from '../../sundial/pressure.js'
import {closing} from './policy.js'
const {Auriga,Haven2}=actors,Vortex=read('models/vortex.json')
const lines=Object.values(trainingLines()).filter(a=>a.build.tank===42)
const train={Vortex,Haven2,Slow:lines[3],Heavy:lines[12],Fast:lines[0],Bolt:lines[1]}
const test={Auriga,Vortex,Haven2,Echo:lines[13],Class:lines[7],Cover:lines[11]}
const make=duelWorker()
function game(seed,condition,seat,enemy,choose,tape){
 const opts=options(seed,condition),order=a=>seat?a.reverse():a
 const sim=make(opts,condition==='open'?'spread':condition==='arena'?'arena':'center',order([Lumen.build,enemy.build]))
 const bot=closing(createAgent(Lumen,opts.side),choose)
 const players=order([f=>{if(tape)tape.push(f);return bot(f)},createAgent(enemy,opts.side)])
 let frames=sim.observe(),state=sim.audit(),ticks=0
 while(ticks<1500&&state.every(q=>q.health>0)){
   frames=sim.step(players.map((p,i)=>p(frames[i])))
   state=sim.audit();ticks++
 }
 const [x,y]=order(state.map(q=>q.health))
 return {x:bot.stats.x??null,r:[+(x>0)-+(y>0),ticks,x,y,bot.stats.moves,bot.stats.arm??0]}
}
const id=process.argv[2],training=id==='train'
if(id==='cost'){
 const {select}=await import('./index.js')
 const times=[]
 for(let i=0;i<6;i++){
   const seed=1798990100+i,tape=[]
   game(seed,'standard',i%2,[Vortex,Haven2,Auriga][i%3],()=>0,tape)
   for(let j=0;j<6;j++)for(const k of j%2?[0,1]:[1,0]){
     const pilot=createAgent(Lumen,3000),bot=k?closing(pilot,select):pilot
     const cpu=process.cpuUsage()
     for(const f of tape)bot(f)
     const {user,system}=process.cpuUsage(cpu)
     if(j)times.push({seed,k,n:tape.length,us:user+system,arm:bot.stats?.arm})
   }
 }
 save('season7/argos/closing/cost.json',times)
 process.exit(0)
}
assert.ok(training||id==='test')
const rows=[],start=performance.now()
let seed=training?1798910000:1798930000
const arms=training?[0,1,2,3,4].map(i=>()=>i):[()=>0,(await import('./index.js')).select]
const panel=training?{Vortex,Haven2}:{Vortex,Haven2,Auriga,Slow:lines[3],Heavy:lines[12]}
for(let i=0;i<(training?40:36);i++)for(const [name,enemy] of Object.entries(panel)){
 const condition=['standard','arena','open','standard'][i%4]
 for(const seat of [0,1]){
   const results=arms.map(fn=>game(seed,condition,seat,enemy,fn))
   for(const g of results)assert.deepEqual(g.x,results[0].x)
   rows.push({seed,condition,name,seat,x:results[0].x,out:results.map(g=>g.r)})
 }
 seed++
 if(rows.length%20===0){
   save('season7/argos/closing/'+id+'.json',rows)
   console.log(rows.length,Math.round((performance.now()-start)/1000),rows.filter(r=>r.x).length,arms.map((_,j)=>rows.reduce((s,r)=>s+r.out[j][0],0)))
 }
}
