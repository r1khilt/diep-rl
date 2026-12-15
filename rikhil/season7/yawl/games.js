import {createAgent} from '../../season4/agents.js'
import {createYawl} from './index.js'
import {duelWorker} from '../../sim/episode.js'
import {options} from '../../season6/duel.js'
import {receiver,profile} from '../transfer/stress.js'
import {modes} from '../polar/bench.js'
import {existsSync} from 'node:fs'
import {save,read} from '../../season6/common.js'
import assert from 'node:assert/strict'

import {Variable as baseline} from '../sirocco/extension.js'
import {Haven2} from '../sirocco/recipe.js'
export {baseline}
const {roster}=read('season7/wild/first-wave.json')
export const targets={Auto5:roster[40],Streamliner:roster[43]}
export const layout={standard:'center',physics:'center',arena:'arena',open:'spread',danny:'spread'}
export function adapter(w,side){
 if(!w.yawl)return createAgent(w,side)
 const {yawl,...base}=w
 return createYawl(yawl,side,createAgent(base,side))
}
let make
export function game({seed,seat,condition},actor,rival,limit=1500,tap){
 assert.ok(Number.isSafeInteger(seed)&&seed>=1990000000&&seed<2000000000&&[0,1].includes(seat))
 const order=a=>seat?[a[1],a[0]]:a
 const pair=order([actor,rival]),mode=modes[condition]
 const {inputTicks,viewTicks,jitterTicks}=profile(mode.transport)
 const opts={...options(seed,mode.condition),inputTicks,viewTicks,jitterTicks}
 const sim=(make??=duelWorker())(opts,layout[mode.condition],pair.map(q=>q.build))
 const bots=pair.map(w=>adapter(w,sim.profile.side))
 const act=bots[seat]
 let changed=0
 bots[seat]=f=>{
  const a=act(f)
  if(act.changed?.())changed++
  tap?.(f,a)
  return a
 }
 const links=mode.transport?bots.map((b,i)=>receiver(b,seed,i,mode.transport)):null
 let frames=sim.observe(),state=sim.audit(),ticks=0
 while(ticks<limit&&state.every(q=>q.health>0)){
   frames=sim.step(bots.map((b,i)=>links?links[i].sample(frames[i],ticks):b(frames[i])))
   state=sim.audit()
   ticks++
 }
 const hp=order(state.map(q=>q.health))
 return [Number(hp[0]>0)-Number(hp[1]>0),ticks,...hp,changed]
}
export function schedule({seed,conditions,enemies,n}){
 const slots=[]
 for(const condition of conditions)for(const enemy of enemies)for(let i=0;i<n;i++,seed++)
  for(const seat of [0,1])slots.push({seed,seat,condition,enemy})
 return slots
}
export const file=k=>'season7/yawl/'+k+'.json'
export function run(name,players,bench,seed,conditions,n,limit=1500,observe){
 const config={seed,conditions,n,limit,enemies:Object.keys(bench)}
 const slots=schedule(config)
 const rows={},usage={jobs:0,ticks:0,ms:0}
 const start=performance.now()
 for(const [id,p] of Object.entries(players)){
   const w=id==='Haven2'?Haven2:p?{...baseline,yawl:p}:baseline
   const data=rows[id]=[]
   for(const q of slots){
     if(usage.jobs%64===0&&existsSync('runs/s7/STOP'))throw Error('Stopped')
     const g=game(q,w,bench[q.enemy],limit,observe?.(q,id))
     data.push(g);usage.jobs++;usage.ticks+=g[1]
   }
   usage.ms=Math.round(performance.now()-start)
   console.log(id,usage.jobs,usage.ms,[1,0,-1].map(v=>data.filter(q=>q[0]===v).length),data.filter(q=>q[4]>0).length)
 }
 const packet={config,players,rows,usage}
 save(file(name),packet)
 return packet
}
