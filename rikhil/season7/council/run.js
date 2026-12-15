import {createAgent} from '../../season4/agents.js'
import {duelWorker} from '../../sim/episode.js'
import {options} from '../../season6/duel.js'
import {receiver,profile} from '../transfer/stress.js'
import {modes} from '../polar/bench.js'
import {save} from '../../season6/common.js'
import {existsSync} from 'node:fs'
import assert from 'node:assert/strict'
import {council,gate} from './index.js'
import {pilots,names,train,core,fresh,hold,controls} from './field.js'
export const file=name=>'season7/council/'+name+'.json'
const layout={standard:'center',physics:'center',arena:'arena',open:'spread',danny:'spread'}
let make
export function game({seed,seat,condition},rival,rule,tap,warm=true){
 assert.ok(Number.isSafeInteger(seed)&&seed>=2040000000&&seed<2050000000&&[0,1].includes(seat))
 const order=a=>seat?[a[1],a[0]]:a
 const mode=modes[condition],{inputTicks,viewTicks,jitterTicks}=profile(mode.transport)
 const opts={...options(seed,mode.condition),inputTicks,viewTicks,jitterTicks}
 const sim=(make??=duelWorker())(opts,layout[mode.condition],order([pilots[0].build,rival.build]))
 const play=council(pilots,sim.profile.side,createAgent,rule,warm),prefix=[]
 const bots=order([f=>{
  const a=play(f)
  if(!play.decision())prefix.push([f?.tick,a.dx,a.dy,a.aimX,a.aimY,a.fire])
  tap?.(f,a)
  return a
 },createAgent(rival,sim.profile.side)])
 const links=mode.transport?bots.map((b,i)=>receiver(b,seed,i,mode.transport)):null
 let frames=sim.observe(),state=sim.audit(),ticks=0
 while(ticks<1500&&state.every(q=>q.health>0)){
  frames=sim.step(bots.map((b,i)=>links?links[i].sample(frames[i],ticks):b(frames[i])))
  state=sim.audit();ticks++
 }
 const hp=order(state.map(q=>q.health))
 return {g:[Number(hp[0]>0)-Number(hp[1]>0),ticks,...hp],prefix,...play.decision()}
}
export function schedule({seed,conditions,enemies,n}){
 const slots=[]
 for(const condition of conditions)for(const enemy of enemies)for(let i=0;i<n;i++,seed++)
  for(const seat of [0,1])slots.push({seed,seat,condition,enemy})
 return slots
}
export const specs={
 train:[train,2040020000,core,6],
 valid:[train,2040030000,core,2],
 fixed:[train,2040040000,hold,2],
 fresh:[fresh,2040050000,hold,3],
 other:[controls,2040060000,['center','burst','sampled'],1]
}
export function run(name,ids){
 const [bench,seed,conditions,n]=specs[name]
 const config={seed,conditions,n,enemies:Object.keys(bench),ids}
 const usage={jobs:0,ticks:0,ms:0},rows=[],start=performance.now()
 for(const q of schedule(config)){
  if(existsSync('runs/s7/STOP'))throw Error('Stopped')
  const a=game(q,bench[q.enemy],0,null,true)
  const g=[a.g]
  for(const id of ids.slice(1)){
   const b=game(q,bench[q.enemy],id,null,true)
   assert.deepEqual(a.prefix,b.prefix);assert.deepEqual(a.x,b.x);assert.equal(a.t,b.t)
   if(!a.x)assert.deepEqual(a.g,b.g)
   g.push(b.g)
  }
  usage.jobs+=g.length;usage.ticks+=g.reduce((sum,v)=>sum+v[1],0)
  rows.push({x:a.x,t:a.t,g})
  usage.ms=Math.round(performance.now()-start)
  if(rows.length%120===0)console.log(name,usage,ids.map((id,j)=>rows.filter(q=>q.g[j][0]>0).length),rows.filter(q=>q.g.some(v=>v[0]>q.g[0][0])).length)
 }
 save(file(name),{config,rows,usage})
}
if(import.meta.main)for(const name of process.argv.slice(2))run(name,[0,1,2])
