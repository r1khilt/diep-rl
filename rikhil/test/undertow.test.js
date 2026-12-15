import test from 'node:test'
import assert from 'node:assert/strict'
import {duelWorker} from '../sim/episode.js'
import {createAgent} from '../season4/agents.js'
import {duel} from '../season6/duel.js'
import {job} from '../season7/league.js'
import {build,preset} from '../season7/builds.js'
import {defaults,lure} from '../season7/undertow/index.js'
import {variants,Tidal} from '../season7/undertow/variants.js'
const seed=975900000

test('Visible matching lateral pursuit triggers a reversal before the periodic turn',()=>{
 const pattern=lure({...defaults,spin:-1,turn:56,lock:8},680)
 const state={x:0,y:0,nx:1,ny:0,rx:300,ry:0,vx:-3,vy:4,ux:0,uy:4,d:300}
 const a=pattern({...state,t:0})
 assert.equal(a.sign,1)
 let q
 for(let t=1;t<=8;t++)q=pattern({...state,t})
 assert.equal(q.sign,-1)
 assert.equal(q.recent,1)
 const feint=lure({...defaults,spin:-1,turn:56,lock:8},680)
 for(let t=0;t<=10;t++)assert.equal(feint({...state,t,vx:3}).sign,1)
})

test('Candidate allocations use 33 legal points and the same reload',()=>{
 for(const w of Object.values(variants))if(w.undertow){
   assert.deepEqual(build(42,w.build.stats),w.build)
   assert.equal(w.build.stats[1],7)
 }
 assert.throws(()=>createAgent({...variants.Wake,build:preset(12)},3000))
})

test('The adaptive movement leaves the underlying command unchanged for jitter or two-tick input',()=>{
 for(const [i,mode] of ['lag','arrival'].entries()){
   const {undertow,...base}=variants.Vine
   const run=p=>duel({...job(p,Tidal,seed+i,0,mode,260),stride:25})
   assert.deepEqual(run(variants.Vine),run(base))
 }
})

test('Shifted and repeated frames preserve movement, state and underlying aim',()=>{
 const q={...variants.Wake,undertow:{...variants.Wake.undertow,collect:true}}
 const {undertow,...plain}=q
 const sim=duelWorker()({side:3000,seed:seed+10},'center',[q.build,Tidal.build])
 const a=createAgent(q,3000),b=createAgent(q,3000),ref=createAgent(plain,3000),rival=createAgent(Tidal,3000)
 let [f,g]=sim.observe(),changed=0
 for(let t=0;t<340&&f.alive&&g.alive;t++){
   const action=a(f),copy={...structuredClone(f),tick:f.tick+517},base=ref(f)
   assert.deepEqual(b(copy),action)
   assert.deepEqual(b.pull(),a.pull())
   assert.deepEqual(b(copy),action)
   assert.equal(b.pull(),undefined)
   assert.deepEqual([action.fire,action.aimX,action.aimY],[base.fire,base.aimX,base.aimY])
   if(action.dx!==base.dx||action.dy!==base.dy)changed++
   ;[f,g]=sim.step([action,rival(g)])
 }
 assert.ok(changed>0)
})

test('The original clash table preserves the mirror and the 4,000-game totals',async()=>{
 const {read}=await import('../season6/common.js')
 const q=read('season7/undertow/clash.json')
 assert.equal(q.table.Helm.mirroredStarts,80)
 const rows=Object.values(q.table).flatMap(t=>t.modes)
 assert.deepEqual([0,1,2].map(i=>rows.reduce((s,r)=>s+r[i],0)),[309,3263,428])
 assert.deepEqual(q.table.Cover.modes[0],[11,10,19])
})

test('Saved schedules are disjoint and the directional ablation preserves the pilot and build',async()=>{
 const {read}=await import('../season6/common.js')
 const {expand}=await import('../season7/ripple/report.js')
 const q=read('season7/undertow/outcomes.json')
 const original=read('season7/undertow/confirmation.json')
 const seen=new Set()
 for(const data of [original,...Object.values(q)]){
   for(const t of data.tasks)for(let i=0;i<data.n;i++){
     assert.equal(t.enemy,'Tidal')
     assert.ok(!seen.has(t.seed+i))
     seen.add(t.seed+i)
   }
   for(const id of Object.keys(data.games))assert.equal(expand(data,id).length,2*data.n*data.tasks.length)
 }
 assert.equal(seen.size,112)
 for(const id of ['Flow','Stone','Shift']){
   const saved=read('season7/undertow/'+id.toLowerCase()+'.json')
   assert.deepEqual(saved,variants[id])
   assert.deepEqual(variants[id+'Still'],{...saved,undertow:{...saved.undertow,adaptive:0}})
 }
 const saved=read('season7/undertow/flow-still.json')
 assert.deepEqual(saved,variants.FlowStill)
 const g=expand(q.fresh,'Flow')[0]
 const r=duel(job(variants.Flow,Tidal,g.seed,g.seat,g.condition,1500))
 assert.equal(r.result,g.result)
})
