import {save,read} from '../../season6/common.js'
import {createAgent} from '../../season4/agents.js'
import {duelWorker} from '../../sim/episode.js'
import {options} from '../../season6/duel.js'
import {receiver,profile} from '../transfer/stress.js'
import {modes} from '../polar/bench.js'
import {existsSync} from 'node:fs'
import {baseline,layout,file,game,targets,schedule} from './games.js'
import {createGuardedAuk} from './guard.js'
import {others,summarize,rivals,draw,difficult} from './verify.js'
import assert from 'node:assert/strict'

let make
export function guardedGame({seed,seat,condition},p,rival,limit=1500,wrapper=createGuardedAuk){
 assert.ok(Number.isSafeInteger(seed)&&seed>=1940000000&&seed<1950000000&&[0,1].includes(seat))
 const order=a=>seat?[a[1],a[0]]:a
 const pair=order([baseline,rival]),mode=modes[condition]
 const {inputTicks,viewTicks,jitterTicks}=profile(mode.transport)
 const opts={...options(seed,mode.condition),inputTicks,viewTicks,jitterTicks}
 const sim=(make??=duelWorker())(opts,layout[mode.condition],pair.map(q=>q.build))
 const bots=pair.map(w=>createAgent(w,sim.profile.side))
 const act=wrapper(p,sim.profile.side,bots[seat])
 let changed=0
 bots[seat]=f=>{
   const out=act(f)
   if(act.changed())changed++
   return out
 }
 const links=mode.transport?bots.map((b,i)=>receiver(b,seed,i,mode.transport)):null
 let frames=sim.observe(),state=sim.audit(),ticks=0
 while(ticks<limit&&state.every(q=>q.health>0)){
   frames=sim.step(bots.map((b,i)=>links?links[i].sample(frames[i],ticks):b(frames[i])))
   state=sim.audit();ticks++
 }
 const hp=order(state.map(q=>q.health))
 return [Number(hp[0]>0)-Number(hp[1]>0),ticks,...hp,changed]
}
export function compareGuard(name,bench,seed,conditions,n,wrapper=createGuardedAuk){
 const p=read('season7/auk/local.json')
 const config={seed,conditions,n,limit:1500,enemies:Object.keys(bench)}
 const rows={Haven2:[],Auk:[]},usage={jobs:0,ticks:0,ms:0}
 const start=performance.now()
 for(const q of schedule(config)){
   if(usage.jobs%64===0&&existsSync('runs/s7/STOP'))throw Error('Stopped')
   const a=game(q,baseline,bench[q.enemy]),b=guardedGame(q,p,bench[q.enemy],1500,wrapper)
   if(!b[4])assert.deepEqual(b,a)
   rows.Haven2.push(a);rows.Auk.push(b)
   usage.jobs+=2;usage.ticks+=a[1]+b[1];usage.ms=Math.round(performance.now()-start)
   if(usage.jobs%256===0)console.log(name,usage)
 }
 const data={config,players:{Haven2:null,Auk:p},guard:wrapper===createGuardedAuk?'fastLaunch':'confirmed',rows,usage}
 const report=summarize(data)
 save(file(name),{...data,report})
 console.log(name,report.all,report.labels)
}
if(import.meta.main){
 const all=Object.keys(modes)
 compareGuard('guard-other',others,1946500000,['center','sampled','burst','physics','far'],2)
 compareGuard('guard-fixed',targets,1946600000,all,12)
 const pool=rivals(1946700000)
 const screen=(await import('./games.js')).run('guard-screen',{Haven2:null},pool,1946710000,difficult,3,1400)
 compareGuard('guard-hard',draw(screen,pool),1946800000,all,4)
}
