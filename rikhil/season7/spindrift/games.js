import {duelWorker} from '../../sim/episode.js'
import {options} from '../../season6/duel.js'
import {profile,receiver} from '../transfer/stress.js'
import {modes} from '../polar/bench.js'
import {read,save} from '../../season6/common.js'
import {existsSync} from 'node:fs'
import assert from 'node:assert/strict'
import {create,actor} from './index.js'
export const file=k=>'season7/spindrift/'+k+'.json'
export const load=k=>read(file(k))
export const gaps=['short','jitter','burst','loss','uneven']
const layout={standard:'center',arena:'arena',open:'spread',physics:'center',danny:'spread'}
let make
export function game(q,player,rival,tap){
 const {seed,seat,condition}=q
 assert.ok(Number.isInteger(seed)&&seed>=2145000000&&seed<2145500000&&[0,1].includes(seat))
 const mode=modes[condition],{inputTicks,viewTicks,jitterTicks}=profile(mode.transport)
 const order=a=>seat?[a[1],a[0]]:a
 const pair=order([player,rival])
 const sim=(make??=duelWorker())({...options(seed,mode.condition),inputTicks,viewTicks,jitterTicks},layout[mode.condition],pair.map(p=>actor(p).build))
 const bots=pair.map(p=>create(p,sim.profile.side)),pilot=bots[seat]
 if(tap)bots[seat]=f=>{const a=pilot(f);tap(f,a);return a}
 const links=mode.transport?bots.map((b,i)=>receiver(b,seed,i,mode.transport)):null
 let view=sim.observe(),state=sim.audit(),t=0
 while(t<1500&&state.every(w=>w.health>0)){
  view=sim.step(bots.map((b,i)=>links?links[i].sample(view[i],t):b(view[i])))
  state=sim.audit();t++
 }
 const hp=order(state.map(w=>w.health))
 return [Number(hp[0]>0)-Number(hp[1]>0),t,...hp,...(pilot.log?.()??[-1,0])]
}
export function schedule({seed,conditions,bench,n}){
 const a=[]
 for(const condition of conditions)for(const enemy of Object.keys(bench))for(let i=0;i<n;i++,seed++)
  for(const seat of [0,1])a.push({condition,enemy,seed,seat})
 return a
}
export function run(key,spec){
 const {players,bench}=spec,rows={},usage={games:0,ticks:0,ms:0},start=performance.now()
 const slots=schedule(spec)
 for(const [id,player] of Object.entries(players)){
  const row=rows[id]=[]
  for(const q of slots){
   if(usage.games%64===0&&existsSync('runs/s7/STOP'))throw Error('Stopped')
   const g=game(q,player,bench[q.enemy])
   row.push(g);usage.games++;usage.ticks+=g[1]
  }
  usage.ms=Math.round(performance.now()-start)
  console.log(key,id,[1,0,-1].map(v=>row.filter(g=>g[0]===v).length),row.filter(g=>g[5]).length,usage.ms)
 }
 const data={spec,rows,usage}
 save(file(key),data)
 return data
}
