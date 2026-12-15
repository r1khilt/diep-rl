import test from 'node:test'
import assert from 'node:assert/strict'
import {targets,game,baseline} from '../season7/sextile/games.js'
import {variant} from '../season7/sextile/search.js'
import {entireField} from '../season7/sextant/panel.js'
import {rivals} from '../season7/orrery/recipe.js'
import {match} from '../season7/polar/bench.js'

test('Sextile standalone package matches the full development roster and mutations',()=>{
 for(const [k,w] of Object.entries(targets))assert.deepEqual(w,entireField[k])
 for(let i=0;i<=14;i++)for(let g=0;g<10;g++){
   const seed=1771050000+100000*i+g
   assert.deepEqual(variant(seed),rivals(['Rocketeer'],seed,1).RocketeerV0)
 }
})
test('Sextile evaluator agrees on both seats across transport and default cameras',()=>{
 const spec={players:{Windrose:baseline},bench:targets,limit:90}
 for(const condition of ['center','physics','burst','uneven'])for(const seat of [0,1]){
  const q={condition,seed:1770999000,seat,enemy:'Rocketeer'}
  const [v,t,x,y]=game(q,baseline,targets.Rocketeer,spec.limit)
  assert.deepEqual([v,t,+(x>0&&y>0),x,y],match(spec,q,'Windrose'))
 }
})

import {rocketLock} from '../season7/sextile/lock.js'
import {survey} from '../season7/sextile/observe.js'
import {createSextile} from '../season7/sextile/index.js'
import {rank} from '../season7/sextile/search.js'
import {read} from '../season6/common.js'
test('Sextile distinguishes a tracked circle plus exhaust from a fading projectile',()=>{
 const view=survey(),lock=rocketLock()
 const observe=(tick,x,radius)=>lock(view({tick,gridX:0,gridY:0,entities:[
  {x:450,y:0,color:15,radius:34,sides:1},{x,y:0,color:15,radius,sides:1},
  {x:420,y:0,color:15,radius:8,sides:1}
 ]}))
 assert.equal(observe(0,400,17),false)
 assert.equal(observe(1,380,18),false)
 assert.equal(observe(3,340,20),false)
 assert.equal(observe(4,320,18),false)
 assert.equal(observe(6,280,18),true)
})
test('Sextile double delivery is idempotent and fallback keeps its prior',()=>{
 const a={dx:0,dy:1,aimX:0,aimY:.45,fire:true}
 let calls=0
 const act=createSextile({lock:true,robust:{}},3000,()=>{calls++;return a})
 const f={alive:true,tick:2,gridX:0,gridY:0,entities:[]}
 assert.equal(act(f),a);assert.equal(act(f),a)
 assert.equal(calls,1);assert.equal(act.changed(),false)
})
test('Sextile evolution reconstructs from raw games and uses its assigned seed band',()=>{
 for(const {data,ranking} of read('season7/sextile/search-0.json').rounds)assert.deepEqual(rank(data),ranking)
 assert.throws(()=>game({seed:1780000000,seat:0,condition:'center'},baseline,targets.Auto5))
})
test('Sextile regenerates all randomized candidates and verifies disjoint pilots',async()=>{
 const {reconstruct}=await import('../season7/sextile/audit.js')
 const load=k=>read('season7/sextile/'+k+'.json')
 const {variants,uniqueHeldOut}=reconstruct([load('search-0'),...load('first'),...load('second')])
 assert.equal(variants,150)
 assert.equal(uniqueHeldOut,5)
})
test('Sextile deployment exactly replays both seats and the archived disruption count',()=>{
 const packet=read('season7/sextile/fixed.json')
 const sextile=read('season7/sextile/local.json')
 assert.deepEqual(packet.players.Sextile,sextile)
 const {n,conditions,seed,limit}=packet.config
 for(const mode of ['center','burst'])for(const seat of [0,1]){
   const offset=conditions.indexOf(mode)*n
   const row=game({seed:seed+offset,seat,condition:mode},{...baseline,sextile},targets.Rocketeer,limit)
   assert.deepEqual(row,packet.rows.Sextile[offset*2+seat])
 }
})
test('Sextile robust action cannot change aim or fire commands',()=>{
 const a={dx:-1,dy:0,aimX:.5,aimY:.25,fire:true}
 const bot=createSextile(read('season7/sextile/local.json'),3000,()=>a)
 for(let i=1;i<=6;i++){
   const frame={tick:i,gridX:0,gridY:0,alive:true,entities:[
     {x:450,y:0,color:15,radius:34,sides:1},
     {x:395-20*i,y:30,color:15,radius:18,sides:1},
     {x:420,y:14,color:15,radius:8,sides:1}]}
   const q=bot(frame)
   assert.deepEqual([q.aimX,q.aimY,q.fire],[a.aimX,a.aimY,a.fire])
 }
})

test('Sextile preserves every recorded other-class trajectory summary',()=>{
 const rows=read('season7/sextile/side.json').rows
 assert.equal(rows.Windrose.length,376)
 assert.deepEqual(rows.Sextile,rows.Windrose)
 assert.ok(rows.Sextile.every(q=>q[4]===0))
})

test('Registered Sextile replays a changed match and its paired seat',()=>{
 const p=read('season7/sextile/fixed.json')
 const spec={limit:1500,bench:targets,players:{Sextile:{...baseline,sextile:read('season7/sextile/local.json')}}}
 const i=p.rows.Sextile.findIndex(q=>q[4]>0)
 assert.ok(i>=0)
 for(const j of [i,i^1]){
   const [r,t,a,b]=p.rows.Sextile[j]
   const condition=p.config.conditions[Math.floor(j/(2*p.config.n))]
   const task={seed:p.config.seed+(j>>1),seat:j%2,condition,enemy:'Rocketeer'}
   assert.deepEqual(match(spec,task,'Sextile'),[r,t,+(a>0&&b>0),a,b])
 }
})

test('The two published search archives reproduce the original 14 cloud workers',async()=>{
 const {verify}=await import('../season7/wild/responses.js')
 const items=['first','second'].flatMap(k=>read('season7/sextile/'+k+'.json'))
 const usage=read('season7/sextile/audit.json').remote
 const packet={name:'wild7-sextile-main',done:true,usage,shards:Object.fromEntries(items.map(q=>[q.shard,q]))}
 verify('main',packet)
 assert.equal(usage.jobs,71680)
 assert.throws(()=>verify('main',{...packet,done:false}))
 const bad=structuredClone(packet)
 bad.shards[1].rounds[0].data.rows.A0[0][1]=1201
 assert.throws(()=>verify('main',bad))
})
