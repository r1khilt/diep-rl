import test from 'node:test'
import assert from 'node:assert/strict'
import {duelWorker} from '../sim/episode.js'
import {createAgent} from '../season4/agents.js'
import {duel} from '../season6/duel.js'
import {job} from '../season7/league.js'
import {preset} from '../season7/builds.js'
import {defaults} from '../season7/breakwater/index.js'
import {rhythm,muzzle,travel,group,H} from '../season7/breakwater/fan.js'
import {field} from '../season7/breakwater/field.js'
import {variants,Tidal,Cover} from '../season7/breakwater/variants.js'
const seed=1029000000
const state={x:0,y:0,rx:300,ry:0,ux:0,uy:0,vx:0,vy:0,d:300}
const frame=(entities=[])=>({gridX:0,gridY:0,entities})
const pellet=(x,color)=>({x,y:0,radius:14,sides:1,color})

test('Inferred center phase follows visible releases and expires without observations',()=>{
 const clock=rhythm()
 const fire=frame([pellet(300-muzzle[0],15)])
 assert.equal(clock(fire,{...state,t:2}).locked,false)
 assert.equal(clock(frame([pellet(300-muzzle[0],2)]),{...state,t:3}).locked,false)
 const seen=clock(fire,{...state,t:4})
 assert.equal(seen.locked,true)
 assert.equal(seen.phase,4)
 assert.equal(clock(frame(),{...state,t:43}).locked,false)
})

test('A queued center appears at the next muzzle and a current firing choice remains free',()=>{
 const bank=field(),s={...state,t:1}
 const clock={phase:2,locked:true,bias:new Float64Array(6)}
 bank.remember(s,{aimX:0,aimY:1})
 const {foes,allies}=bank.project(frame(),s,clock,defaults)
 const a=allies[0]
 assert.equal(a.start,1)
 assert.equal(a.bank[0],0)
 assert.ok(Math.abs(a.x[1])<1e-8)
 assert.equal(a.y[1],muzzle[0])
 assert.equal(a.y[5],muzzle[0]+travel[4])
 assert.equal(foes[0].start,1)
 const b=bank.project(frame(),{...s,t:3},clock,defaults)
 assert.ok(b.foes.some(q=>q.start===2))
 assert.ok(!b.allies.some(q=>q.start===2))
 for(const q of b.foes.concat(b.allies)){
   assert.ok(group[(3+q.start-2)%16]>=0)
   for(let h=0;h<q.start;h++)assert.equal(q.bank[h],0)
   for(let h=q.start+1;h<=H;h++)assert.ok(q.bank[h]>=0&&q.bank[h]<=q.bank[h-1])
 }
 const off=bank.project(frame(),s,clock,{...defaults,future:0})
 assert.deepEqual(off,{foes:[],allies:[]})
})

test('Only realized overlap can be carried into a later frame',()=>{
 const bank=field(),p={...defaults,future:0}
 const step=(x,t)=>bank.project(frame([pellet(x,2),pellet(300-x,15)]),{...state,t},{},p)
 step(90,0)
 const a=step(120,1)
 assert.equal(a.allies[0].bank[0],1)
 assert.ok(a.allies[0].bank[1]<1)
 const b=step(150,2)
 assert.equal(b.allies[0].bank[0],1-p.rate)
 assert.equal(b.foes[0].bank[0],1-p.rate)
 const c=step(180,3)
 assert.equal(c.allies[0].bank[0],1-p.rate)
})

test('Irregular camera delivery and a non-fan leave the parent policy unchanged',()=>{
 for(const [i,[mode,enemy]] of [['lag',Cover],['arrival',Tidal],['standard',{build:preset(12),pilot:{}}]].entries()){
   const run=p=>duel({...job(p,enemy,seed+i,0,mode,260),stride:25})
   assert.deepEqual(run(variants.Safe),run(Tidal))
 }
 assert.throws(()=>createAgent({...variants.Safe,breakwater:{future:99}},3000))
})

test('Duplicate frames and time origin have no effect on release, steering or forecast state',()=>{
 const weights={...variants.Shield,breakwater:{...variants.Shield.breakwater,collect:true}}
 const sim=duelWorker()({side:3000,seed:seed+25},'center',[weights.build,Tidal.build])
 const a=createAgent(weights,3000),b=createAgent(weights,3000),ref=createAgent(Tidal,3000),rival=createAgent(Cover,3000)
 let [f,g]=sim.observe(),locked=0,turned=0,aimed=0
 for(let t=0;t<750&&f.alive&&g.alive;t++){
   const action=a(f),copy={...structuredClone(f),tick:f.tick+517},base=ref(f)
   assert.deepEqual(b(copy),action)
   const sample=a.pull()
   assert.deepEqual(b.pull(),sample)
   assert.deepEqual(b(copy),action)
   assert.equal(b.pull(),undefined)
   if(sample?.locked){assert.equal(sample.phase,2);locked++}
   if(action.dx!==base.dx||action.dy!==base.dy)turned++
   if(action.aimX!==base.aimX||action.aimY!==base.aimY){assert.ok(group[t%16]>=0);aimed++}
   ;[f,g]=sim.step([action,rival(g)])
 }
 assert.ok(locked>0&&turned>0&&aimed>0,JSON.stringify({locked,turned,aimed}))
})

test('Projected interception adjusts steering only by the absorbed fraction',async()=>{
 const {fire}=await import('../season7/breakwater/plan.js')
 const s={...state,t:0},a={aimX:.55,aimY:0,fire:true}
 const q={r:14,power:1,start:2,threat:1,x:new Float64Array(H+1).fill(muzzle[0]),
   y:new Float64Array(H+1),bank:new Float64Array(H+1).fill(1),risks:new Float64Array(9).fill(1)}
 const near={pressure:1,scores:new Float64Array(9).fill(1)}
 const far={scores:new Float64Array(9).fill(1/9)}
 const p={...defaults,protect:5,couple:1,intercept:1}
 const answer=fire(s,a,{foes:[q]},far,p,6,660,near)
 assert.equal(answer.aimY,0)
 assert.equal(near.pressure,1-p.rate)
 for(const v of near.scores)assert.equal(v,1-p.rate)
 assert.equal(q.bank[2],1)
})

test('Saved policies differ only in emissions and the development starts are disjoint',async()=>{
 const {read}=await import('../season6/common.js')
 const {expand}=await import('../season7/ripple/report.js')
 const {summarizePanel}=await import('../season7/breakwater/report.js')
 const safe=read('season7/breakwater/safe.json')
 const still=read('season7/breakwater/safe-still.json')
 assert.deepEqual(safe,variants.Safe)
 assert.deepEqual(still,variants.SafeStill)
 assert.deepEqual(still,{...safe,breakwater:{...safe.breakwater,future:0}})
 const tables=read('season7/breakwater/development.json'),starts=new Set()
 tables.confirmation=read('season7/breakwater/confirmation.json')
 Object.assign(tables,read('season7/breakwater/transfer.json'))
 for(const q of Object.values(tables)){
   const n=q.n*q.tasks.length
   assert.equal(q.usage.jobs,2*n*Object.keys(q.games).length)
   for(const t of q.tasks)for(let i=0;i<q.n;i++){
     assert.ok(!starts.has(t.seed+i))
     starts.add(t.seed+i)
   }
   for(const id of Object.keys(q.games))assert.equal(expand(q,id).length,2*n)
 }
 const report=summarizePanel(tables.third,'Safe')
 assert.deepEqual(report.all.scores.Safe,[28,12,16])
 assert.deepEqual(report['Tidal/standard'].scores.Safe,[15,5,8])
 const check=summarizePanel(tables.confirmation,'Safe')
 assert.equal(check.all.points.starts,64)
 assert.deepEqual(check.all.scores.Safe,[62,30,36])
 assert.deepEqual(check.all.scores.SafeStill,[66,28,34])
 assert.deepEqual(check['Tidal/standard'].scores.Safe,[38,13,13])
 const g=expand(tables.third,'Safe')[0]
 assert.equal(duel(job(safe,Tidal,g.seed,g.seat,g.condition,1500)).result,g.result)
})

test('Pilot rechecks and held-out panel use separate starts and the saved winner replays',async()=>{
 const {read}=await import('../season6/common.js')
 const {expand}=await import('../season7/ripple/report.js')
 const policy=read('season7/breakwater/local.json')
 const pilot=read('season7/breakwater/pilot.json')
 assert.deepEqual(policy.breakwater,pilot.history.at(-1).settings)
 assert.deepEqual({...policy,breakwater:undefined},{...Tidal,breakwater:undefined})
 assert.equal(pilot.next-pilot.seed,3*(2+4))
 assert.ok(pilot.next<=pilot.hold)
 assert.equal(pilot.usage.jobs,3*(2*10*2+2*4*4)+3*2*6*4)
 const rows=expand(pilot,'Trained')
 for(const r of rows)assert.ok(r.seed>=pilot.hold&&r.seed<pilot.holdEnd)
 const g=rows[0]
 assert.equal(duel(job(policy,Tidal,g.seed,g.seat,g.condition,1500)).result,g.result)
})
