import assert from 'node:assert/strict'
import {duelWorker} from '../../sim/episode.js'
import {createAgent} from '../../season4/agents.js'
import {options} from '../../season6/duel.js'
import {read,save} from '../../season6/common.js'
import {modes} from '../polar/bench.js'
import {receiver,profile} from '../transfer/stress.js'
import {Rapid5} from '../sundial/speed.js'
import {entireField} from '../sextant/panel.js'
import {rivals} from '../orrery/recipe.js'
import {summarize} from '../league.js'
export const file=k=>'season7/kittiwake/'+k+'.json'
export const subset=keys=>Object.fromEntries(keys.map(k=>[k,entireField[k]]))
export const mutate=(keys,seed,n)=>rivals(keys,seed,n,false,entireField)
export const all={...modes,
 sparse:{condition:'danny',transport:{viewTicks:2,inputTicks:2,jitterTicks:2,drop:.26,burst:5}},
 faster:{condition:'arena',transport:{viewTicks:1,inputTicks:1,jitterTicks:1,drop:.18,burst:4}},
 slower:{condition:'danny',transport:{viewTicks:3,inputTicks:3,jitterTicks:2,drop:.22,burst:6}}}
const make=duelWorker()
export function play(q,enemy,wrap,limit=1500){
 const {seed,seat,condition}=q
 assert.ok(Number.isSafeInteger(seed)&&seed>=2142000000&&seed<=2142999999)
 const {condition:k,transport}=all[condition]
 const p=options(seed,k)
 if(transport){
   const {inputTicks,viewTicks,jitterTicks}=profile(transport)
   Object.assign(p,{inputTicks,viewTicks,jitterTicks})
 }
 const order=a=>seat?a.reverse():a
 const sim=make(p,{arena:'arena',danny:'spread',open:'spread'}[k]??'center',order([Rapid5.build,enemy.build]))
 const side=sim.profile.side
 const pilot=createAgent(Rapid5,side)
 const bot=wrap?wrap(side,pilot):pilot
 const bots=order([bot,createAgent(enemy,side)])
 const peers=transport&&bots.map((b,i)=>receiver(b,seed,i,transport))
 let f=sim.observe(),state=sim.audit(),ticks=0
 while(ticks<limit&&state.every(s=>s.health>0)){
   f=sim.step(bots.map((b,i)=>peers?peers[i].sample(f[i],ticks):b(f[i])))
   state=sim.audit();ticks++
 }
 const hp=order(state.map(s=>s.health))
 return {...q,hp,ticks,result:Number(hp[0]>0)-Number(hp[1]>0),timeout:hp.every(h=>h>0),...bot.report?.()}
}
export function* schedule(seed,n,enemies,keys){
 for(const condition of keys)for(const enemy in enemies)for(let i=0;i<n;i++,seed++)for(const seat of [0,1])yield {condition,enemy,seed,seat}
}
if(import.meta.main){
 const enemies=Object.fromEntries(Object.entries(entireField).filter(([k])=>k!=='SpreadShot'))
 const rows=[]
 for(const q of schedule(2142030000,2,enemies,['burst','sampled'])){
  rows.push(play(q,enemies[q.enemy]))
 }
 save(file('survey'),rows)
 for(const k of ['burst','sampled']){
  const games=rows.filter(g=>g.condition===k)
  console.log(k,summarize(games),games.filter(g=>g.result!==1).map(g=>g.enemy))
 }
}
