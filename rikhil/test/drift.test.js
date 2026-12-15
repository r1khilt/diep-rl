import test from 'node:test'
import assert from 'node:assert/strict'
import {duelWorker} from '../sim/episode.js'
import {createAgent} from '../season4/agents.js'
import {run} from '../season7/drift/games.js'
import {lagFilter,slots} from '../season7/drift/filter.js'
import {defaults} from '../season7/drift/index.js'
import {variants,Beacon,rivals} from '../season7/drift/variants.js'
import {receiver} from '../season7/transfer/stress.js'
const seed=1239000000

test('A matching center release can update only previously issued commands',()=>{
 const filter=lagFilter()
 const frame=(tick,entities=[])=>({tick,entities,gridX:0,gridY:0})
 const old=filter.observe(frame(101))
 filter.remember(old,{fire:true,aimX:0,aimY:1})
 const wrong=filter.observe(frame(104))
 filter.remember(wrong,{fire:true,aimX:1,aimY:0})
 const now=filter.observe(frame(109,[{sides:1,color:2,radius:14,x:0,y:67}]))
 assert.equal(now.matches,1)
 assert.ok(now.mass[8]>old.mass[8])
 assert.ok(now.mass[5]<old.mass[5])
 assert.ok(Math.abs(now.mass.reduce((s,v)=>s+v,0)-1)<1e-10)
 for(const q of slots(now,defaults)){
   assert.ok(q.h>=2&&q.h<=16)
   assert.equal(now.c.times[q.g],(now.t+q.h-now.c.offset+now.c.period)%now.c.period)
 }
})

test('Steady camera cadences preserve the base policy even with fixed extra delay',()=>{
 for(const [i,condition] of ['clean','fixed','half'].entries()){
   const play=w=>run({seed:seed+i,seat:i%2,condition,policies:[w,i===2?rivals.Direct:rivals.Tidal],limit:320})
   assert.deepEqual(play(variants.Duck),play(Beacon))
 }
})

test('Irregular cadence uses only camera history, independent of tick origin and retries',()=>{
 const p={seed:seed+7,side:3000,inputTicks:2,viewTicks:2,jitterTicks:2}
 const w={...variants.Snap,drift:{...variants.Snap.drift,collect:true}}
 const a=createAgent(w,p.side),b=createAgent(w,p.side),other=createAgent(rivals.Direct,p.side)
 const sim=duelWorker()(p,'center',[w.build,rivals.Direct.build])
 const profile={drop:.2,burst:4}
 let changed=0
 const one=receiver(f=>{
   const result=a(f),sample=a.pull(),copy={...structuredClone(f),tick:f.tick+273}
   assert.deepEqual(b(copy),result)
   assert.deepEqual(b.pull(),sample)
   assert.deepEqual(b(copy),result)
   assert.equal(b.pull(),undefined)
   if(sample){changed++;assert.ok(sample.matches>0)}
   return result
 },p.seed,0,profile)
 const two=receiver(other,p.seed,1,profile)
 let frames=sim.observe()
 for(let t=0;t<750&&frames.every(q=>q?.alive!==false);t++){
   frames=sim.step([one.sample(frames[0],t),two.sample(frames[1],t)])
 }
 assert.ok(changed>0)
})

test('Calibrated slot weights improve marked-command timing under jitter and missing frames',async()=>{
 const {read}=await import('../season6/common.js')
 const q=read('season7/drift/diagnostic.json')
 for(const key of ['fixed','half','clean'])assert.equal(q[key].active,0)
 for(const key of ['jitter','loss','burst','uneven']){
   const r=q[key]
   assert.equal(r.delays.reduce((a,b)=>a+b,0),r.active)
   assert.ok(r.active>=400&&r.two>=r.top&&r.top>r.fixed)
   assert.ok(r.error<r.constant)
 }
})

test('Paired controls keep the same policy and set the effective delay to five ticks',async()=>{
 const {read}=await import('../season6/common.js')
 const {constant}=await import('../season7/drift/variants.js')
 for(const id of ['Blend','Coastline']){
   const selected=read('season7/drift/'+id.toLowerCase()+'.json')
   const control=read('season7/drift/'+id.toLowerCase()+'fixed.json')
   assert.deepEqual(selected,variants[id])
   assert.deepEqual(control,constant(selected))
   assert.deepEqual(control,variants[id+'Fixed'])
 }
})

test('Held-out starts are independent and both finalists preserve fixed and non-target controls',async()=>{
 const {read}=await import('../season6/common.js')
 const {expand}=await import('../season7/ripple/report.js')
 const {compare}=await import('../season7/drift/report.js')
 const development=read('season7/drift/development.json')
 const confirmation=read('season7/drift/confirmation.json')
 const checks=read('season7/drift/controls.json')
 const starts=new Set()
 for(const block of [...Object.values(development),confirmation,...Object.values(checks)]){
   const size=block.tasks.length*block.n*2
   assert.equal(block.usage.jobs,Object.keys(block.games).length*size)
   for(const id of Object.keys(block.games))assert.equal(expand(block,id).length,size)
   for(const q of block.tasks)for(let i=0;i<block.n;i++){
     assert.ok(!starts.has(q.seed+i))
     starts.add(q.seed+i)
   }
 }
 const used=new Set(Object.values(development).flatMap(q=>q.tasks.map(t=>t.enemy)))
 for(const t of confirmation.tasks)assert.ok(!used.has(t.enemy))
 for(const block of Object.values(checks))for(const id of ['Blend','Coastline']){
   assert.deepEqual(block.games[id],block.games.Beacon)
   assert.equal(block.repeats[id],block.games.Beacon.length)
 }
 const q=compare(confirmation,'Coastline')
 assert.deepEqual(q.all.scores.Coastline,[134,53,13])
 assert.equal(q.all.points.starts,100)
 assert.equal(q.all.deltas.Beacon.points.mean,.3475)
 const g=expand(confirmation,'Coastline').find(q=>q.enemy==='Stream'&&q.condition==='burst')
 const row=run({...g,policies:[variants.Coastline,rivals.Stream],limit:1500})
 assert.equal(row.result,g.result)
})

test('Saved pilot was selected before its evaluation, replays exactly and uses the full horizon',async()=>{
 const {read}=await import('../season6/common.js')
 const {expand}=await import('../season7/ripple/report.js')
 const pilot=read('season7/drift/pilot.json')
 const w=read('season7/drift/local.json')
 assert.deepEqual(w.drift,pilot.history.at(-1).drift)
 assert.equal(pilot.next-pilot.seed,3*(2+4))
 assert.ok(pilot.next<=pilot.hold)
 assert.equal(pilot.evaluation.usage.jobs,420)
 const rows=expand(pilot.evaluation,'Trained')
 assert.ok(rows.every(r=>r.seed>=pilot.hold&&r.seed<pilot.holdEnd))
 const g=rows[1]
 assert.equal(run({...g,policies:[w,rivals[g.enemy]],limit:1500}).result,g.result)
})

test('All game archives reconstruct disjoint seed blocks and retain the paired pilot comparison',async()=>{
 const {read}=await import('../season6/common.js')
 const {compare}=await import('../season7/drift/report.js')
 const load=id=>read('season7/drift/'+id+'.json')
 const pilot=load('pilot'),paired=load('paired')
 const all=[...Object.values(load('development')),load('confirmation'),...Object.values(load('controls')),
   load('lag'),load('queue'),pilot.evaluation,paired]
 const starts=new Set()
 for(const q of all)for(const t of q.tasks)for(let i=0;i<q.n;i++){
   const k=t.seed+i
   assert.ok(k>=1230000000&&k<1240000000&&(k<pilot.seed||k>=pilot.next))
   assert.ok(!starts.has(k))
   starts.add(k)
 }
 assert.equal(all.reduce((s,q)=>s+q.usage.jobs,0),4396)
 const check=compare(paired,'Trained')
 assert.deepEqual(check.all.scores.Coastline,[108,39,13])
 assert.deepEqual(check.all.scores.Trained,[112,47,1])
 assert.equal(check.all.deltas.Coastline.points.mean,-.0125)
})
