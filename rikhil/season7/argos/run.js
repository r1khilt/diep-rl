import assert from 'node:assert/strict'
import {duelWorker} from '../../sim/episode.js'
import {options} from '../../season6/duel.js'
import {save,read} from '../../season6/common.js'
import {createAgent} from '../../season4/agents.js'
import {Lumen} from '../lumen/recipe.js'
import {actors} from '../auriga/recipe.js'
import {trainingLines} from '../sundial/pressure.js'
import {menu,finish} from './policy.js'
const {Auriga,Haven2}=actors,Vortex=read('models/vortex.json')
const lines=Object.values(trainingLines()).filter(a=>a.build.tank===42)
const train={Vortex,Haven2,Slow:lines[3],Heavy:lines[12],Fast:lines[0],Bolt:lines[1]}
const test={Auriga,Vortex,Haven2,Echo:lines[13],Class:lines[7],Cover:lines[11]}
const make=duelWorker()
function game(seed,condition,seat,enemy,choose,tape){
 const opts=options(seed,condition),order=a=>seat?a.reverse():a
 const sim=make(opts,condition==='open'?'spread':condition==='arena'?'arena':'center',order([Lumen.build,enemy.build]))
 const bot=finish(createAgent(Lumen,opts.side),choose,opts.side,choose.rush??(()=>0))
 const players=order([f=>{if(tape)tape.push(f);return bot(f)},createAgent(enemy,opts.side)])
 let frames=sim.observe(),state=sim.audit(),ticks=0
 while(ticks<1500&&state.every(q=>q.health>0)){
   frames=sim.step(players.map((p,i)=>p(frames[i])))
   state=sim.audit();ticks++
 }
 const [x,y]=order(state.map(q=>q.health))
 return {late:bot.stats.late??null,x:bot.stats.x??null,r:[+(x>0)-+(y>0),ticks,x,y,bot.stats.moved,bot.stats.rush?12+bot.stats.rush:bot.stats.arm??0]}
}
const id=process.argv[2],training=id==='train'||id==='aim'
if(id==='cost'){
 const times=[]
 for(let i=0;i<6;i++){
   const tape=[],seed=1798990000+i
   game(seed,'standard',i%2,Object.values(test)[i],()=>0,tape)
   const {choose,rush}=await import('./index.js')
   for(let j=0;j<6;j++)for(const k of j%2?[0,1]:[1,0]){
     const pilot=createAgent(Lumen,3000),bot=k?finish(pilot,choose,3000,rush):pilot
     const cpu=process.cpuUsage()
     for(const f of tape)bot(f)
     const {user,system}=process.cpuUsage(cpu)
     if(j)times.push({seed,k,n:tape.length,us:user+system,arm:bot.stats?.arm})
   }
 }
 save('season7/argos/cost.json',times)
 process.exit(0)
}
if(id==='late'){
 const rows=[]
 for(const {seed,seat,name,condition,out} of read('season7/argos/train.json')){
   if(out[0][1]<=1160)continue
   const results=[1,2].map(k=>game(seed,condition,seat,train[name],Object.assign(()=>0,{rush:()=>k})))
   assert.deepEqual(results[0].late,results[1].late)
   rows.push({seed,seat,name,condition,x:results[0].late,out:[out[0],...results.map(g=>g.r)]})
   if(rows.length%12===0)console.log(rows.length)
 }
 save('season7/argos/late.json',rows)
 process.exit(0)
}
assert.ok(training||id==='test')
const rows=[],start=performance.now()
let seed=training?1798900000:1798950000
const arms=id==='aim'?[9,10,11,12].map(i=>()=>i):training?menu.map((_,i)=>()=>i):(await import('./index.js')).controls
for(let i=0;i<(training?24:20);i++)for(const [name,enemy] of Object.entries(training?train:test)){
 const condition=['standard','arena','open','standard'][i%4]
 for(const seat of [0,1]){
   const results=arms.map(fn=>game(seed,condition,seat,enemy,fn))
   for(const g of results)assert.deepEqual(g.x,results[0].x)
   rows.push({seed,condition,name,seat,...(training?{}:{late:results[0].late}),x:results[0].x,out:results.map(g=>g.r)})
 }
 seed++
 if(rows.length%12===0){
   save('season7/argos/'+id+'.json',rows)
   console.log(rows.length,Math.round((performance.now()-start)/1000),rows.filter(r=>r.x).length,arms.map((_,j)=>rows.reduce((s,r)=>s+r.out[j][0],0)))
 }
}
