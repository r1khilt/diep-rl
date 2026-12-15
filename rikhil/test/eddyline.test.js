import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {fit,pick} from '../season7/eddyline/fit.js'
import {select,createEddyline} from '../season7/eddyline/playable.js'
import {eddyline} from '../season7/eddyline/index.js'
const load=k=>read('season7/eddyline/'+k+'.json')
const model=load('local')
const player={build:{tank:42,stats:[0,7,7,7,2,6,4,0]}}
const base=()=>({dx:-1,dy:0,aimX:.34,aimY:-.1,fire:true})
const body={x:560,y:0,color:15,radius:31,sides:4}
const escort={x:340,y:0,color:15,radius:17,sides:1}
const frame=(tick,entities=[body,escort])=>({tick,entities,alive:true,gridX:0,gridY:0,healthFraction:1})
test('Eddyline requires the simultaneous Factory signature and a valid build',()=>{
 assert.throws(()=>createEddyline({},4000,()=>base))
 const bot=createEddyline(player,4000,()=>base)
 for(let i=0;i<20;i++)assert.deepEqual(bot(frame(i,i%2?[body]:[escort])),base())
 assert.equal(bot.usage(),0)
})
test('Eddyline caches frames, preserves aim and releases control on schedule',()=>{
 let calls=0
 const bot=createEddyline(player,4000,()=>f=>{calls++;return base(f)})
 for(let i=0;i<320;i++){
   const f=frame(i),a=bot(f)
   assert.equal(a,bot(f))
   assert.equal(a.aimX,base().aimX)
   assert.equal(a.aimY,base().aimY)
   assert.equal(a.fire,true)
   if(i>=247)assert.deepEqual(a,base())
 }
 assert.equal(calls,320)
 assert.equal(bot.usage(),247)
})
test('Eddyline stops extrapolating a hidden hull after 25 ticks',()=>{
 const bot=eddyline(base,4000,select)
 bot(frame(0))
 for(let i=1;i<80;i++)if(i>25)assert.deepEqual(bot(frame(i,[])),base())
})
test('Eddyline rebuilds the frozen policies from the six different nominees',()=>{
 const {rows,arms}=load('credit')
 assert.equal(new Set(arms.slice(1).map(p=>JSON.stringify(p))).size,6)
 assert.deepEqual(arms,model.arms)
 for(const q of model.models)assert.deepEqual(fit(rows,q.depth),q.tree)
 const chosen=model.models.reduce((a,b)=>b.total>a.total?b:a)
 assert.deepEqual(chosen.tree,model.tree)
 for(const {x} of rows)if(x){
   assert.ok(x.length===18&&x.every(Number.isFinite))
   assert.deepEqual(select(x),arms[pick(chosen.tree,x)])
 }
})
test('Eddyline training and evaluation have separate seeds and paired seats',()=>{
 const seen=new Set()
 const rounds=Array.from({length:16},(_,i)=>['round'+i,40,13])
 for(const [id,n,k] of [['screen',120,16],...rounds,['first',600,2],['credit',600,7],['primary',1600,2],['transfer',1120,2],['helios',1000,2],['ablate',600,7]]){
   const {rows,arms}=load(id)
   assert.equal(rows.length,n)
   assert.equal(arms.length,k)
   assert.equal(arms[0],null)
   if(k===2&&id!=='first')assert.deepEqual(arms[1],model)
   rows.forEach(({job,x,out},i)=>{
     assert.equal(job.seat,i%2)
     if(job.seat)assert.deepEqual({...job,seat:0},rows[i-1].job)
     else{
       assert.ok(!seen.has(job.seed)&&job.seed>=2009300000&&job.seed<2009600000)
       seen.add(job.seed)
     }
     assert.equal(out.length,k)
     assert.equal(out[0][2],0)
     assert.ok(!x||x.every(Number.isFinite))
     for(const [result,ticks,changes] of out){
       assert.ok([-1,0,1].includes(result)&&ticks>0&&ticks<=1500&&changes>=0&&changes<=ticks)
       if(changes===0)assert.deepEqual([result,ticks],out[0].slice(0,2))
     }
   })
 }
})
test('Eddyline cost replays use the same delivered tapes',()=>{
 const times=load('cost')
 assert.equal(times.length,200)
 for(const {seed,n,us} of times){
   assert.ok(n>0&&us>0)
   for(const arm of [0,1])assert.equal(times.filter(t=>t.seed===seed&&t.n===n&&t.arm===arm).length,5)
 }
})
import {equip,createEddylineAgent} from '../season7/eddyline/playable.js'
import {playable as juno} from '../season7/juno/playable.js'
import {playable as zenith} from '../season7/zenith/playable.js'
import {playable as helios} from '../season7/helios/playable.js'
test('Eddyline preserves the original build and delegates once for Juno, Zenith and HeliosPress',()=>{
 for(const pilot of [juno('Juno',read),zenith('Zenith',read),helios('HeliosPress',read)]){
   const packet=equip(pilot)
   assert.equal(packet.build,pilot.build)
   assert.equal(packet.pilot,pilot)
   const restored=JSON.parse(JSON.stringify(packet))
   let n=0
   const act=createEddylineAgent(restored,4000,(inner,side)=>{
     assert.equal(inner,restored.pilot)
     assert.equal(side,4000)
     n++
     return base
   })
   assert.deepEqual(act(frame(0,[])),base())
   assert.equal(n,1)
 }
})
test('Eddyline rejects nested, malformed and mixed-build packets',()=>{
 const packet=equip(player)
 assert.throws(()=>equip(packet))
 assert.throws(()=>equip({build:{tank:42,stats:player.build.stats.map(String)}}))
 for(const p of [{...packet,eddyline:1},{...packet,pilot:packet},{...packet,extra:0},
   {...packet,build:{tank:42,stats:[0,7,7,7,5,4,3,0]}},{...packet,pilot:{build:{tank:52}}}])
   assert.throws(()=>createEddylineAgent(p,3000,()=>base))
 for(const side of [0,-1,NaN,Infinity])assert.throws(()=>createEddylineAgent(packet,side,()=>base))
})
import {game} from '../season7/lagoon/game.js'
test('Eddyline wraps the real Juno pilot in a Factory duel',()=>{
 const pilot=juno('Juno',read),rival=read('season7/corona/model.json')
 const packet=equip(pilot)
 const [result,ticks,changes]=game(pilot,rival,{seed:2009597000,mode:'center',seat:0},
   (base,side)=>createEddylineAgent(packet,side,()=>base))
 assert.ok([-1,0,1].includes(result)&&ticks>0&&changes>0)
})
