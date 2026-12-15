import assert from 'node:assert/strict'
import {Equinox,roster} from '../equinox/recipe.js'
import {options} from '../../season6/duel.js'
import {createAgent} from '../../season4/agents.js'
import {duelWorker} from '../../sim/episode.js'
import {createTurnstile} from './index.js'
import {save} from '../../season6/common.js'
import {summarize} from '../league.js'
const make=duelWorker()
export function game(p,b,seed,seat,condition,limit=1500){
 assert.ok(Number.isSafeInteger(seed)&&seed>=1540000000&&seed<1550000000)
 const order=x=>seat?[x[1],x[0]]:x
 const sim=make(options(seed,condition),{open:'spread',arena:'arena'}[condition]??'center',order([Equinox.build,b.build]))
 const side=sim.profile.side
 const bot=createTurnstile(p,side,createAgent(Equinox,side))
 const bots=order([bot,createAgent(b,side)])
 let f=sim.observe(),s=sim.audit(),ticks=0
 while(ticks<limit&&s.every(q=>q.health>0)){
  f=sim.step([bots[0](f[0]),bots[1](f[1])])
  s=sim.audit()
  ticks++
 }
 const hp=order(s.map(q=>q.health))
 return {seed,seat,condition,ticks,hp,result:Number(hp[0]>0)-Number(hp[1]>0),timeout:hp.every(x=>x>0),...bot.sample()}
}
export const arms={
 Keep:{keep:true},
 Seek:{seek:110,delay:0,period:1,on:0},
 Crush:{seek:110,delay:0,period:80,on:60,gap:165,slide:.6,inertia:.3,lead:4},
 Charge:{seek:110,delay:0,period:80,on:80,gap:65,slide:0,inertia:0,lead:0},
 Circle:{seek:110,delay:0,period:80,on:80,gap:250,slide:1.2,inertia:.2,lead:7},
 Strafe:{seek:110,delay:0,period:62,on:45,gap:390,slide:1.6,inertia:.2,lead:null,flip:true},
 Snipe:{seek:110,delay:0,period:72,on:72,gap:510,slide:.9,inertia:.4,lead:7},
 Sweep:{seek:110,delay:0,period:48,on:48,gap:375,slide:1.25,inertia:.1,lead:0},
 Drift:{seek:110,delay:0,period:96,on:40,gap:320,slide:.9,inertia:.8,lead:12}
}
export function evaluate(players,enemy,b,seed,n,modes){
 const records={}
 for(const [k,p] of Object.entries(players)){
  const rows=[]
  for(let i=0;i<n;i++)for(const seat of [0,1])rows.push({...game(p,b,seed+i,seat,modes[i%modes.length]),enemy})
  records[k]=rows
  const {w,l,d}=summarize(rows)
  console.log(enemy,k,w,l,d,rows.filter(g=>g.kind).length,rows.filter(g=>g.kind&&g.kind!==enemy.replace(/[0-9]+$/,"")).length)
 }
 return records
}
if(import.meta.main){
 const data={}
 for(const [i,k] of ['Triplet','Twin'].entries())data[k]=evaluate(arms,k,roster[k],1540100000+1000*i,8,['standard','physics'])
 save('runs/s7/turnstile-screen.json',data)
}
