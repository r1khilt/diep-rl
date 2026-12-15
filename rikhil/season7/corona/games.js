import {createAgent} from '../../season4/agents.js'
import {duelWorker} from '../../sim/episode.js'
import {options} from '../../season6/duel.js'
import {profile,receiver} from '../transfer/stress.js'
import {modes} from '../polar/bench.js'
import {read,save} from '../../season6/common.js'
import {existsSync} from 'node:fs'
import {createCorona,school} from './index.js'
import assert from 'node:assert/strict'
import {digest} from '../matched.js'
export const file=k=>'season7/corona/'+k+'.json'
export const load=k=>read(file(k))
const model=k=>read('models/'+k+'.json')
export const train={Vortex:model('vortex'),Rapid5:model('rapid5'),Haven2:model('haven2')}
export const core=['center','physics','half','sampled','burst','jitter']
export const shift=Object.keys(modes).filter(k=>!core.includes(k))
const layout={standard:'center',arena:'arena',physics:'center',open:'spread',danny:'spread'}
let make
export function game(q,p,rival,{observe,tap}={}){
 const {seed,seat,condition}=q
 assert.ok(Number.isInteger(seed)&&seed>=1793700000&&seed<1793990000&&[0,1].includes(seat))
 const mode=modes[condition],{inputTicks,viewTicks,jitterTicks}=profile(mode.transport)
 const order=a=>seat?[a[1],a[0]]:a
 const sim=(make??=duelWorker())({...options(seed,mode.condition),inputTicks,viewTicks,jitterTicks},layout[mode.condition],order([p.build??school.build,rival.build]))
 const pilot=createCorona(p,sim.profile.side,observe)
 let changed=0
 const play=f=>{
  const a=pilot(f)
  if(pilot.changed?.())changed++
  tap?.(f,a,sim.profile.side)
  return a
 }
 const bots=order([play,createAgent(rival,sim.profile.side)])
 const links=mode.transport?bots.map((b,i)=>receiver(b,seed,i,mode.transport)):null
 let frames=sim.observe(),state=sim.audit(),t=0
 while(t<1500&&state.every(w=>w.health>0)){
  frames=sim.step(bots.map((b,i)=>links?links[i].sample(frames[i],t):b(frames[i])))
  state=sim.audit();t++
 }
 const hp=order(state.map(q=>q.health))
 return [Number(hp[0]>0)-Number(hp[1]>0),t,...hp,changed]
}
export const hashes=bench=>Object.fromEntries(Object.entries(bench).map(([k,w])=>[k,digest(w)]))
export function schedule({seed,conditions,bench,n}){
 const a=[]
 for(const condition of conditions)for(const enemy of Object.keys(bench))for(let i=0;i<n;i++,seed++)
  for(const seat of [0,1])a.push({seed,seat,condition,enemy})
 return a
}
export function run(name,{bench,players,seed,conditions,n},hook){
 const spec={players,seed,conditions,n,bench:hashes(bench)}
 const slots=schedule(spec),usage={games:0,ticks:0,ms:0},rows={},start=performance.now()
 for(const [k,p] of Object.entries(players)){
  const row=rows[k]=[]
  for(const q of slots){
   if(usage.games%64===0&&existsSync('runs/s7/STOP'))throw Error('Stopped')
   const g=game(q,p,bench[q.enemy],hook?.(q,k))
   row.push(g);usage.games++;usage.ticks+=g[1]
  }
  usage.ms=Math.round(performance.now()-start)
  console.log(name,k,[1,0,-1].map(v=>row.filter(q=>q[0]===v).length),usage)
 }
 const packet={spec,rows,usage}
 save(file(name),packet)
 return packet
}
