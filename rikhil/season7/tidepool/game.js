import assert from 'node:assert/strict'
import {options} from '../../season6/duel.js'
import {duelWorker} from '../../sim/episode.js'
import {createAgent} from '../../season4/agents.js'
import {modes as standardModes} from '../polar/bench.js'
export const modes={...standardModes,
 fastIn:{condition:'danny',transport:{inputTicks:0,viewTicks:2,jitterTicks:2,drop:.2,burst:4}},
 slowIn:{condition:'danny',transport:{inputTicks:5,viewTicks:2,jitterTicks:2,drop:.2,burst:4}},
 split:{condition:'danny',transport:{inputTicks:1,viewTicks:3,jitterTicks:2,drop:.2,burst:4}},
 soft:{condition:'arena',transport:{inputTicks:1,viewTicks:2,jitterTicks:1,drop:.15,burst:3}},
 hard:{condition:'danny',transport:{inputTicks:4,viewTicks:3,jitterTicks:2,drop:.25,burst:5}},
 offsetLoss:{condition:'arena',transport:{inputTicks:3,viewTicks:1,jitterTicks:1,drop:.22,burst:5}},
 longBurst:{condition:'danny',transport:{inputTicks:2,viewTicks:3,jitterTicks:2,drop:.2,burst:7}},
 reduced:{condition:'danny',transport:{inputTicks:1,viewTicks:1,jitterTicks:1,drop:.16,burst:5}},
 heavy:{condition:'danny',transport:{inputTicks:3,viewTicks:2,jitterTicks:2,drop:.23,burst:6}},
 centerLoss:{condition:'standard',transport:{inputTicks:2,viewTicks:2,jitterTicks:2,drop:.2,burst:4}}
}
import {profile,receiver} from '../transfer/stress.js'
import {createTidepool} from './index.js'
import {Variable as reference} from '../sirocco/extension.js'
export {reference}
const make=duelWorker()
export function play({seed,seat,condition,enemy},b,p,limit=1500,pilot=reference){
 assert.ok(seed>=2050000000&&seed<2060000000&&Number.isSafeInteger(seed))
 const {condition:format,transport}=modes[condition]
 const settings=options(seed,format)
 if(transport){
   const {inputTicks,viewTicks,jitterTicks}=profile(transport)
   Object.assign(settings,{inputTicks,viewTicks,jitterTicks})
 }
 const order=a=>seat?[a[1],a[0]]:a
 const sim=make(settings,{open:'spread',danny:'spread',arena:'arena'}[format]??'center',order([pilot.build,b.build]))
 const side=sim.profile.side
 const bot=createTidepool(p,side,createAgent(pilot,side))
 const actors=order([bot,createAgent(b,side)])
 const peers=transport&&actors.map((act,i)=>receiver(act,seed,i,transport))
 let s=sim.audit(),f=sim.observe(),ticks=0
 while(ticks<limit&&s.every(x=>x.health>0)){
   f=sim.step(actors.map((act,i)=>peers?peers[i].sample(f[i],ticks):act(f[i])))
   ticks++
   s=sim.audit()
 }
 const hp=order(s.map(x=>x.health))
 return {seed,seat,condition,enemy,ticks,result:Number(hp[0]>0)-Number(hp[1]>0),timeout:hp.every(x=>x>0),hp,...bot.sample()}
}
export const conditions=['center','open','physics','clean','short','sampled','half','burst','uneven']
export function* schedule(seed,n,enemies,keys=conditions){
 assert.ok(Number.isInteger(n)&&n>0&&seed>=2050000000&&seed+n*keys.length*Object.keys(enemies).length<=2060000000)
 for(const condition of keys)for(const enemy in enemies)for(let i=0;i<n;i++,seed++)for(const seat of [0,1])yield {seed,condition,enemy,seat}
}
