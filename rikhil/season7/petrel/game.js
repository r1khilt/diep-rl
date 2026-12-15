import assert from 'node:assert/strict'
import {duelWorker} from '../../sim/episode.js'
import {createAgent} from '../../season4/agents.js'
import {options} from '../../season6/duel.js'
import {read,save} from '../../season6/common.js'
import {receiver,profile} from '../transfer/stress.js'
import {digest} from '../matched.js'
import {all as standard,mutate,subset} from '../kittiwake/game.js'
import {createKittiwake} from '../kittiwake/index.js'
import {createPlayable} from '../kittiwake/playable.js'
import {createPetrel} from './index.js'
import {interval} from '../stats.js'
import {summarize} from '../league.js'
export {mutate,subset,createAgent}
export const Vortex=read('models/vortex.json')
assert.equal(digest(Vortex),'0d8e4f28ba2a0f1d6b60f63cf6f8880158d47956d53c3c5ed9cca721268839f2')
export const file=k=>'season7/petrel/'+k+'.json'
export const targets=['Triplet','Twin','PentaShot','MachineGun']
export const modes={...standard,
 displaced:{condition:'arena',transport:{inputTicks:1,viewTicks:6,stride:2}},
 mid:{condition:'standard',transport:{inputTicks:2,viewTicks:3,stride:2}},
 nearOdd:{condition:'open',transport:{inputTicks:0,viewTicks:1,stride:2}},
 slowIn:{condition:'danny',transport:{inputTicks:5,viewTicks:2,jitterTicks:2,drop:.2,burst:4}},
 fastIn:{condition:'danny',transport:{inputTicks:0,viewTicks:2,jitterTicks:2,drop:.2,burst:4}},
 thin:{condition:'arena',transport:{inputTicks:5,viewTicks:2,stride:2}},
 sparseIn:{condition:'danny',transport:{inputTicks:4,viewTicks:3,jitterTicks:2,drop:.26,burst:5}},
 asym:{condition:'arena',transport:{inputTicks:1,viewTicks:3,jitterTicks:2,drop:.13,burst:4}},
 slowHalf:{condition:'danny',transport:{inputTicks:4,stride:2}},
 dropGap:{condition:'open',transport:{inputTicks:1,viewTicks:1,drop:.31,burst:4,jitterTicks:2}}}
for(const delay of [1,2,3,4,5,6,7,8,9]){
 modes['lag'+delay]={condition:'danny',transport:{inputTicks:delay,stride:2}}
}
const strict=read('season7/kittiwake/strict.json')
const make=duelWorker()
export function actor(config,side){
 if(!config)return createAgent(Vortex,side)
 if(config.noTree)return createKittiwake({...strict,drift:true},side,createAgent(Vortex,side))
 if(config.frozen)return createPlayable(side,createAgent(Vortex,side))
 return createPetrel(Vortex,side,createAgent,config)
}
export function play(q,enemy,config,limit=1500,tape){
 const {seed,seat,condition}=q
 assert.ok(Number.isSafeInteger(seed)&&seed>=2144000000&&seed<2144500000)
 const {condition:k,transport}=modes[condition]
 const p=options(seed,k)
 if(transport){
   const {inputTicks,viewTicks,jitterTicks}=profile(transport)
   Object.assign(p,{inputTicks,viewTicks,jitterTicks})
 }
 const order=a=>seat?a.reverse():a
 const sim=make(p,{arena:'arena',danny:'spread',open:'spread'}[k]??'center',order([Vortex.build,enemy.build]))
 const side=sim.profile.side
 const bot=actor(config,side)
 if(tape)tape.side=side
 const record=f=>{if(f?.alive)tape.frames.push(f);return bot(f)}
 const bots=order([tape?record:bot,createAgent(enemy,side)])
 const peers=transport&&bots.map((b,i)=>receiver(b,seed,i,transport))
 let f=sim.observe(),state=sim.audit(),ticks=0
 while(ticks<limit&&state.every(s=>s.health>0)){
   f=sim.step(bots.map((b,i)=>peers?peers[i].sample(f[i],ticks):b(f[i])))
   state=sim.audit();ticks++
 }
 const hp=order(state.map(x=>x.health))
 return {...q,hp,ticks,result:Number(hp[0]>0)-Number(hp[1]>0),timeout:hp.every(h=>h>0),...bot.report?.()}
}
export function summary(rows){
 const out={}
 for(const name in rows[0]){
   const gs=rows.map(r=>r[name])
   const vs=k=>interval(gs,rows.map(r=>r[k]),4000,2144490000)
   out[name]={...summarize(gs),changed:gs.filter(g=>g.changes).length,actions:gs.reduce((s,g)=>s+(g.changes||0),0),
    delta:vs('Vortex'),...(rows[0].Frozen?{vsFrozen:vs('Frozen')}:{})}
 }
 return out
}
export function run(label,arms,seed,n,enemies,keys){
 const rows=[],stats={}
 for(const condition of keys){
   const group=[]
   for(const enemy in enemies)for(let i=0;i<n;i++,seed++)for(const seat of [0,1]){
    const q={condition,enemy,seed,seat},row={}
    for(const [k,cfg] of Object.entries(arms)){
      const g=play(q,enemies[enemy],cfg)
      if(row.Vortex&&!g.changes)assert.deepEqual([g.hp,g.ticks],[row.Vortex.hp,row.Vortex.ticks])
      row[k]=g
    }
    rows.push(row);group.push(row)
   }
   stats[condition]=summary(group)
   console.log(label,condition,Object.entries(stats[condition]).map(([k,g])=>[k,g.w,g.l,g.d,g.changed]))
 }
 stats.all=summary(rows)
 for(const seat of [0,1])stats['seat'+seat]=summary(rows.filter(r=>r.Vortex.seat===seat))
 for(const enemy in enemies)stats[enemy]=summary(rows.filter(r=>r.Vortex.enemy===enemy))
 save(file(label+'-rows'),rows)
 save(file(label),stats)
}
