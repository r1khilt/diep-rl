import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {options} from '../../season6/duel.js'
import {duelWorker} from '../../sim/episode.js'
import {createAgent} from '../../season4/agents.js'
import {modes} from '../polar/bench.js'
import {profile,receiver} from '../transfer/stress.js'
import {createRudder} from './index.js'
export const reference=read('models/windrose.json')
const make=duelWorker()
export function play({seed,seat,condition,enemy},b,p,limit=1500){
 assert.ok(seed>=1750000000&&seed<1760000000&&Number.isSafeInteger(seed))
 const {condition:format,transport}=modes[condition]
 const settings=options(seed,format)
 if(transport){
   const {inputTicks,viewTicks,jitterTicks}=profile(transport)
   Object.assign(settings,{inputTicks,viewTicks,jitterTicks})
 }
 const order=a=>seat?[a[1],a[0]]:a
 const sim=make(settings,{open:'spread',danny:'spread',arena:'arena'}[format]??'center',order([reference.build,b.build]))
 const side=sim.profile.side
 const bot=createRudder(p,side,createAgent(reference,side))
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
 assert.ok(Number.isInteger(n)&&n>0&&seed>=1750000000&&seed+n*keys.length*Object.keys(enemies).length<=1760000000)
 for(const condition of keys)for(const enemy in enemies)for(let i=0;i<n;i++,seed++)for(const seat of [0,1])yield {seed,condition,enemy,seat}
}
