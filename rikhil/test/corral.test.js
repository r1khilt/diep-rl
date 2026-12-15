import test from 'node:test'
import assert from 'node:assert/strict'
import {allowed,bench,controls} from '../season7/corral/roster.js'
import {createCorral,staging,tracks} from '../season7/corral/index.js'
import {converge} from '../season7/corral/impact.js'
import {core} from '../season7/corral/maple.js'
import {panel,modes,match} from '../season7/corral/pool.js'
import {get,training,confirm,follow} from '../season7/corral/replay.js'
import {switcher,choices} from '../season7/corral/late.js'
import {plan,report} from '../season7/corral/confirm.js'
import {stress} from '../season7/transfer/stress.js'
import {duelWorker} from '../sim/episode.js'

const frame=t=>({tick:t,gridX:0,gridY:0,healthFraction:1,alive:true,entities:[
 {color:15,sides:1,radius:31,x:320,y:50},
 {color:2,sides:3,radius:13,x:105+t,y:42},{color:2,sides:3,radius:13,x:139+t,y:94},
 {color:2,sides:3,radius:13,x:119+t,y:112},{color:2,sides:3,radius:15,x:130+t,y:130},
 {color:15,sides:1,radius:13,x:235-t,y:83},{color:15,sides:3,radius:13,x:30,y:12}
]})
test('Corral follows only intact friendly drones and uses rounded camera geometry',()=>{
 const observe=tracks()
 observe(frame(0))
 const s=observe(frame(2))
 assert.equal(s.team.length,3)
 assert.ok(s.team.every(q=>q.known&&Math.abs(q.u-1/.9)<1e-7))
 assert.equal(s.shots.length,1)
 const c=staging(s,{arc:1.1,depth:570},650)
 assert.ok(Math.abs(c.x)<=650&&Math.abs(c.y)<=650)
 assert.equal(staging(s,{arc:1.1,depth:570},650,c.sign).sign,c.sign)
})
test('joint contact controller preserves movement and keeps all aim values legal',()=>{
 const observe=tracks()
 const first=observe(frame(0)),s=observe(frame(2))
 const move={dx:1,dy:0,aimX:1,aimY:1,fire:true}
 assert.equal(converge(first,{},move,850),move)
 assert.equal(converge(s,{minimum:4},move,850),move)
 for(const p of [{},{radius:900,arc:1900,extension:2200},{width:22,delay:6}]){
   const q=converge(s,p,move,850)
   assert.equal(q.dx,move.dx);assert.equal(q.dy,move.dy)
   assert.ok(Math.abs(q.aimX)<=1&&Math.abs(q.aimY)<=1&&q.fire)
 }
})
test('controller uses local time, ignores repeated frames and rejects illegal builds',()=>{
 const model=get('local')
 for(const p of [model,{build:model.build,corral:{count:0}}]){
   const a=createCorral(p,4000),b=createCorral(p,4000)
   assert.deepEqual(a(null),{})
   for(let t=0;t<60;t+=2){
     const f=frame(t),q=a(f)
     assert.equal(q,a({...f,entities:[]}))
     assert.deepEqual(q,b({...f,tick:t+700}))
     assert.ok(Math.abs(q.aimX)<=1&&Math.abs(q.aimY)<=1&&q.fire!==false)
   }
 }
 assert.throws(()=>createCorral({...model,build:bench.Northstar.build},4000))
})
test('the independent adapter replicates the reference transport on matched Maple starts',()=>{
 const make=duelWorker()
 for(const [mode,seat] of [['third',0],['lag',1],['open',1]]){
   const job=panel(1290600000+seat,1,[mode],['Northstar'],80)[seat]
   const base=stress({...job,condition:'open',policies:[controls.Maple,bench.Northstar],transport:modes[mode][1]})
   const q=match(make,controls.Maple,job)
   assert.deepEqual([q.ticks,q.result,q.timeout],[base.ticks,base.result,base.timeout])
   assert.equal(q.margin,+(base.hp[0]/198-base.hp[1]/178).toFixed(5))
 }
})
test('selection and confirmation use paired disjoint starts with independent transport panels',()=>{
 assert.throws(()=>allowed(1299999999,2))
 assert.throws(()=>panel(1290000000,1,['unknown']))
 const testSeeds=new Set()
 for(const [mode,[seed,n]] of Object.entries(plan)){
   const jobs=panel(seed,n,[mode],Object.keys(bench))
   assert.equal(jobs.length,4*n)
   for(let i=0;i<n;i++){
     assert.ok(!testSeeds.has(seed+i))
     testSeeds.add(seed+i)
   }
 }
 for(const key of ['base','probe','wide','clock','maple','contact']){
   const data=get(key)
   for(let i=0;i<data.n*data.conditions.length;i++)assert.ok(!testSeeds.has(data.seed+i))
 }
 const search=get('search')
 for(let i=0;i<=search.plan.stages;i++)
   for(let j=0;j<search.plan.n*4;j++)assert.ok(!testSeeds.has(search.seed+1000*i+j))
})
test('all fitted scores, training selection and frozen confirmation metrics reproduce',()=>{
 const s=get('search'),q=get('confirm')
 training(s)
 assert.deepEqual(s.selected,q.selected)
 assert.deepEqual(core({impact:s.selected}),get('local'))
 confirm(q)
 q.results.third.results.Northstar.Corral.records[0][0]=5
 assert.throws(()=>confirm(q))
})
test('paired win statistic differs from score when a timeout turns into a loss',()=>{
 const g=panel(1290700000,1,['open']).map(r=>({...r,result:0,timeout:true}))
 const p=report(g.map(r=>({...r,result:r.seat?1:-1,timeout:false})),g)
 assert.equal(p.win.mean,.5)
 assert.equal(p.score.mean,0)
 assert.equal(p.converted,1)
 assert.equal(p.regressed,1)
})

test('half-time switch leaves all early Maple actions unchanged and reproduces fresh outcomes',()=>{
 const model=switcher(choices.Half)
 const a=createCorral(model,4000)
 const b=createCorral({...model,corral:{...model.corral,window:{start:99999}}},4000)
 for(let t=0;t<750;t+=10)assert.deepEqual(a(frame(t)),b(frame(t)))
 follow(get('late'),get('follow'))
})
