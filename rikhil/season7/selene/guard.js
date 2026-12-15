import {save} from '../../season6/common.js'
import {createAgent} from '../../season4/agents.js'
import {trainingLines} from '../sundial/pressure.js'
import {digest} from '../matched.js'
import {vortex,held,schedule,path,play} from './game.js'
import {createSelene} from './index.js'

const others=Object.fromEntries(Object.entries(trainingLines()).filter(([,w])=>w.build.tank!==42))
const plans=[
 [others,schedule(others,1799550000,1,['lag7','thin'])],
 [held,schedule(held,1799560000,1,['half','sampled','nearEven','twinDelay','burst','center'])]
]
const rows=[]
for(const [roster,jobs] of plans)for(const job of jobs){
 const tape={frames:[]},game=play(job,roster,null,tape)
 const baseline=createAgent(vortex,tape.side)
 const expected=tape.frames.map(f=>baseline(f))
 const changes={}
 for(const [key,p] of Object.entries({Selene:{},Press:{pressure:true}})){
   const act=createSelene(p,tape.side,createAgent(vortex,tape.side))
   let changed=0
   for(let i=0;i<tape.frames.length;i++){
     const a=expected[i],b=act(tape.frames[i])
     if(a.aimX!==b.aimX||a.aimY!==b.aimY||a.dx!==b.dx||a.dy!==b.dy||a.fire!==b.fire)changed++
   }
   changes[key]=changed
   if(changed)console.log(job,key,changed)
 }
 rows.push({...job,...game,n:expected.length,hash:digest(expected),changes})
 if(rows.length%20===0){
   save(path('guard'),rows)
   console.log(rows.length,'games')
 }
}
save(path('guard'),rows)
