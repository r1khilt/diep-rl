import test from 'node:test'
import assert from 'node:assert/strict'
import {duel} from '../season6/duel.js'
import {read} from '../season6/common.js'
import {config} from '../season7/lens/config.js'
import {run} from '../season7/lens/games.js'
import {tracker,match,trace,encode} from '../season7/lens/source.js'
import {createLens,recorder,slot} from '../season7/lens/index.js'
import {schedule as training} from '../season7/lens/shard.js'
import {compile,reflect} from '../season7/intercept/network.js'
import {signature} from '../season7/intercept/shard.js'
const c=config(1310100000,384,1250)
const seed=1319000000
const enemy=(radius,x,y)=>({x,y,radius,sides:1,color:15,self:false})
const frame=t=>({alive:true,tick:t,healthFraction:1,gridX:0,gridY:0,entities:[
 ...[0,1,2,3,4,5].map(i=>enemy(10,20,490-60*i-21*(t%2))),
 ...(t%16===2?[{...enemy(14,67,0),color:2}]:[])]})

test('A back-projected ray uses its measured direction rather than a radial bearing',()=>{
 const a=[{x:120,y:500,u:0,v:0}],b=[{x:106,y:460,u:0,v:0,d:Math.hypot(106,460)}]
 match(b,a,2)
 assert.equal(b[0].u,-7)
 assert.equal(b[0].v,-20)
 assert.ok(trace(b,0,0,750).x>180)
 const q=[{x:92,y:420,u:0,v:0}]
 match(q,b,6)
 assert.equal(q[0].link,undefined)
})

test('Tracker follows incoming rounds without a body and rejects a large center round',()=>{
 const watch=tracker(800)
 let s
 for(let t=0;t<10;t++){
   const f=frame(t)
   f.entities=Array.from({length:5},(_,i)=>enemy(10,0,530-i*60-t*20))
   s=watch(f,t)
 }
 assert.ok(s&&s.age===Infinity&&s.ny>.99)
 const x=encode({...s,ux:0,uy:0},{h:31,delay:2},800)
 assert.equal(x.length,36)
 assert.ok(x.every(v=>Number.isInteger(v)&&Math.abs(v)<=120))
 assert.equal(watch({...frame(10),entities:[enemy(14,0,300)]},10),undefined)
 for(let t=11;t<35;t++)assert.equal(watch(frame(t),t),undefined)
})

test('The cropped observer cannot see a body outside its own window',()=>{
 const [full,crop]=[tracker(800),tracker(800,.65)]
 let a,b
 for(let t=0;t<9;t++){
   const f=frame(t)
   f.entities=[enemy(34,15,520),...Array.from({length:7},(_,i)=>enemy(10,0,350-i*36-t*20))]
   a=full(f,t);b=crop(f,t)
 }
 assert.equal(a.age,0)
 assert.equal(b.age,Infinity)
})

test('A missing body is never treated as a target label, even when a prediction exists',()=>{
 const q=recorder(),g={h:5,tx:100,ty:10,line:0,scale:8,g:0,r:100,base:0}
 q.add(0,g,[],1)
 const visible={...frame(3),entities:[enemy(34,100,50)]}
 q.observe(visible,3)
 assert.equal(q.rows.length,0)
 q.observe(frame(5),5)
 q.observe(visible,6)
 assert.equal(q.rows.length,0)
 q.add(6,g,[],1);q.observe(visible,12)
 assert.equal(q.rows.length,1)
 assert.equal(q.rows[0].offset,40)
 assert.equal(q.rows[0].kind,1)
 q.add(12,g,[],2);q.observe(visible,20)
 assert.equal(q.rows.length,1)
})

test('Ordered camera cadence and duplicated inputs agree with league matches',()=>{
 const actor={...c.pilot,lens:{mode:'record'}}
 let labels=0
 for(const [i,condition] of ['standard','lag','arrival'].entries()){
   const job={seed:seed+i,seat:i%2,condition,enemy:'Stream',actor:'Record'}
   const game=run(job,{Record:actor},c.train,550)
   const expected=duel({...job,policies:[c.pilot,c.train.Stream],limit:550})
   for(const key of ['hp','result','timeout','ticks'])assert.deepEqual(game[key],expected[key])
   labels+=game.sample.rows.length
   assert.equal(game.sample.changed,0)
 }
 assert.ok(labels>0)
})

test('Slot estimates cover standard, delayed and regular half cadence',()=>{
 const l={c:{period:16,times:[0,3,6,8,11,14],points:9,offset:2},t:48}
 assert.equal(slot(l).delay,2)
 l.c.offset=5
 assert.equal(slot(l).delay,5)
 assert.equal(slot(l,{kind:'stable',active:true,delay:4,group:3}).g,3)
})

test('Disjoint training shards preserve each paired seat and held policies',()=>{
 const jobs=training(c,0,c.starts)
 assert.deepEqual(jobs,[...training(c,0,116),...training(c,116,c.starts-116)])
 assert.equal(new Set(jobs.map(g=>g.seed)).size,c.starts)
 assert.ok(jobs.every(g=>!Object.hasOwn(c.held,g.enemy)))
 assert.throws(()=>training(c,-1,1))
})

test('Exported weights reflect signed features and agree with independent Torch inference',()=>{
 const q=read('season7/lens/training.json'),{p,x}=q.report.reference
 const predict=compile(read('season7/lens/network.json'))
 const y=predict(x),mirror=predict(reflect(x))
 assert.equal(q.hash,signature(c))
 assert.ok(y.every((v,i)=>Math.abs(v-p[i])<1e-6&&Math.abs(v-mirror[16-i])<1e-12))
 assert.equal(q.by.all.n,q.by.hidden.n+q.by.visible.n+q.by.cropped.n)
 assert.ok(q.by.hidden.n>500)
})

test('Camera history ignores duplicates, absolute tick origin and private metadata',()=>{
 const net=read('season7/lens/network.json')
 const w={...c.pilot,lens:{mode:'learned',net,collect:true}}
 const pilot=()=>({fire:true,aimX:.55,aimY:0,dx:1,dy:0})
 const [a,b]=[0,1].map(()=>createLens(w,3000,pilot))
 for(let t=0;t<140;t++){
   const f=frame(t),g={...f,tick:t+217,get seed(){throw Error('seed')},get enemy(){throw Error('rival')}}
   f.entities=f.entities.filter(o=>o.color===2)
   f.entities.push(...Array.from({length:6},(_,i)=>enemy(10,0,510-i*60-(t%3)*20)))
   g.entities=f.entities
   const r=a(f)
   assert.deepEqual(b(g),r)
   assert.deepEqual(b(g),r)
   assert.ok(Math.abs(r.aimX)<=1&&Math.abs(r.aimY)<=1)
 }
 assert.deepEqual(a.sample(),b.sample())
 assert.ok(a.sample().active>0&&a.sample().changed>0)
})

test('Activation controls expose non-target classes whose firing patterns can resemble Streamliner',()=>{
 const q=read('season7/lens/controls.json')
 assert.equal(q.usage.jobs,q.enemies.length*q.modes.length*2)
 assert.equal(q.usage.jobs,q.rows.length)
 assert.equal(q.counts.Direct.engaged,6)
 for(const id of ['Aurora','Cover','Spread Shot','Sprayer','Factory','Overlord'])assert.equal(q.counts[id].engaged,0)
 assert.deepEqual(Object.keys(q.counts).filter(k=>q.counts[k].engaged),['Auto Gunner','Auto 5','Auto 3','Auto Smasher','Direct'])
})

test('Ablations preserve the held camera observations and natural examples',()=>{
 const {hash,report}=read('season7/lens/ablations.json'),fit=read('season7/lens/training.json')
 assert.equal(hash,fit.hash)
 for(const r of Object.values(report)){
   for(const k of ['visible','hidden','cropped'])assert.equal(r[k].n,fit.by[k].n)
 }
 assert.ok(report.Natural.sizes.train<report.Lens.sizes.train)
 assert.deepEqual(report.Snapshot.sizes,report.Lens.sizes)
 assert.ok(Math.abs(report.Lens.hidden.overlap-fit.by.hidden.overlap.learned)<.001)
})

test('Recorded runs have disjoint seeds, matched seat pairs and reproducible outcomes',async()=>{
 const {summary}=await import('../season7/lens/report.js')
 const {expand}=await import('../season7/ripple/report.js')
 const file=name=>read('season7/lens/'+name+'.json')
 const starts=new Set(training(c,0,c.starts).map(q=>q.seed))
 for(const block of ['screen','confirmation','known','fallback']){
   const data=file(block)
   assert.equal(data.hash,signature(c))
   assert.equal(data.usage.jobs,data.n*2*data.tasks.length*Object.keys(data.games).length)
   for(const q of data.tasks){
     if(block==='confirmation')assert.ok(Object.hasOwn(c.held,q.enemy))
     if(block==='known')assert.ok(Object.hasOwn(c.train,q.enemy))
     for(let i=0;i<data.n;i++){
       assert.ok(!starts.has(q.seed+i))
       starts.add(q.seed+i)
     }
   }
   for(const id of Object.keys(data.games))assert.equal(expand(data,id).length,data.games.Lens.length)
 }
 const data=file('confirmation'),stats=summary(data)
 assert.equal(stats.all.Lens.paired.starts,96)
 const g=expand(data,'Lens').find(q=>q.enemy==='Fast'&&q.condition==='lag')
 const lens={...c.pilot,lens:{mode:'learned',net:file('network')}}
 const check=run({...g,actor:'Lens'},{Lens:lens},c.held,data.limit)
 assert.equal(check.result,g.result)
})

test('Guard requires a simultaneous nearby pair and never restarts the excluded controller',async()=>{
 const {volley,createGuardedLens}=await import('../season7/lens/guard.js')
 const body=enemy(34,410,80),one=enemy(10,360,80),other=enemy(10,362,60)
 assert.equal(volley({entities:[body,one]}),false)
 assert.equal(volley({entities:[one,other]}),false)
 assert.equal(volley({entities:[body,one,other]}),true)
 const adjacent=[body,enemy(10,329,80),enemy(10,319,80)]
 assert.equal(volley({entities:adjacent},true),true)
 assert.equal(volley({entities:adjacent}),false)
 assert.equal(volley({entities:[body,one,enemy(10,349,80)]}),false)
 const policy={...c.pilot,lens:{mode:'coast',collect:true}}
 const match=createGuardedLens(policy,3000,f=>({tick:f.tick}))
 assert.deepEqual(match({...frame(10),entities:[body,one,other]}),{tick:10})
 for(let t=11;t<110;t++)assert.deepEqual(match(frame(t)),{tick:t})
 assert.equal(match.sample().rejected,true)
 assert.equal(match.sample().changed,0)
})

test('Guard comparison replays both original policies and retains fresh paired starts',()=>{
 const file=name=>read('season7/lens/'+name+'.json')
 const fallback=file('fallback'),replay=file('replay'),turrets=file('turrets'),streams=file('guarded')
 assert.deepEqual(replay.tasks,fallback.tasks)
 for(const name of ['Lens','Aurora'])assert.deepEqual(replay.games[name],fallback.games[name])
 assert.ok(replay.games.Guarded.every(g=>g===1))
 assert.deepEqual(turrets.games.Guarded,turrets.games.Aurora)
 const tight=file('tight'),verify=file('verify')
 assert.deepEqual(tight.games.Guarded,tight.games.Aurora)
 assert.ok(tight.games.Guarded.every(g=>g===1))
 assert.deepEqual(verify.games.Guarded,verify.games.Lens)
 assert.equal(verify.stats.rejected,1)
 const seeds=new Set()
 for(const panel of [replay,turrets,streams,file('tight'),file('verify')]){
   assert.equal(panel.flags.length,panel.games.Guarded.length)
   assert.equal(panel.usage.jobs,3*panel.games.Guarded.length)
   for(const q of panel.tasks)for(let i=0;i<panel.n;i++){
     assert.ok(!seeds.has(q.seed+i));seeds.add(q.seed+i)
   }
   for(const [i,[rejected,changed]] of panel.flags.entries()){
     if(!rejected)assert.equal(panel.games.Guarded[i],panel.games.Lens[i])
     if(!changed)assert.equal(panel.games.Guarded[i],panel.games.Aurora[i])
   }
 }
})
