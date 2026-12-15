import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {compile,reflect} from '../season7/intercept/network.js'
import {signature} from '../season7/intercept/shard.js'
import {expand} from '../season7/ripple/report.js'
import {config} from '../season7/glint/config.js'
import {schedule as training} from '../season7/glint/shard.js'
import {screenConfig,run as screen} from '../season7/glint/screen.js'
import {run} from '../season7/glint/games.js'
import {players} from '../season7/glint/evaluate.js'
import {createGlint} from '../season7/glint/index.js'
import {invert,link,tracker,travel} from '../season7/glint/source.js'
import {parry} from '../season7/glint/policy.js'

const file=k=>read('season7/glint/'+k+'.json')
const c=config(1380500000,512,1250),seed=1389000000
const model=file('network'),fit=file('training')
const weights=players(c,{...fit,net:model})
const rival=(radius,x,y)=>({color:15,sides:1,radius,x,y,self:false})
const frame=(tick,entities)=>({tick,alive:true,gridX:0,gridY:0,healthFraction:1,entities})

test('The screen contains every eligible champion and both seats on each condition',()=>{
 const s=file('screen'),cfg=screenConfig()
 assert.deepEqual(cfg.actor,c.pilot)
 assert.equal(s.enemies.length,42)
 assert.deepEqual(s.enemies,Object.keys(cfg.roster))
 assert.equal(s.usage.jobs,504)
 for(const q of Object.values(cfg.roster))assert.ok(![42,52].includes(q.build.tank))
 const rows=s.records.filter(r=>r.enemy==='Ranger')
 assert.equal(rows.filter(r=>r.result===-1).length,7)
 assert.equal(new Set(rows.map(g=>g.seed)).size,6)
})

test('An exact drag sequence recovers the hidden launch origin, not the camera edge',()=>{
 const q={startX:17,startY:750-travel(5),x:17,y:750-travel(9),first:21}
 const m=invert(q,25,900)
 assert.ok(Math.abs(m.x-17)<1e-9&&Math.abs(m.y-750)<15)
 assert.ok(Math.abs(m.born-15)<.4)
 assert.equal(invert(q,33,900),undefined)
 const irregular=[{x:10,y:450}]
 link(irregular,[{x:10,y:522,first:3,startX:10,startY:522}],2,5)
 assert.equal(irregular[0].measured,36)
 assert.ok(irregular[0].v<0)
})

test('Fast sparse rounds can reveal a hidden source while small rounds veto the controller',()=>{
 const watch=tracker(820)
 const image=t=>frame(t,[rival(14,0,Math.round(716-travel(t)))])
 assert.equal(watch(image(2),2),undefined)
 const s=watch(image(3),3)
 assert.ok(s&&s.ny>.99&&s.age===Infinity)
 assert.equal(watch(frame(4,[rival(10,0,300)]),4),undefined)
 assert.equal(watch(image(5),5),undefined)
 const slow=tracker(820)
 slow(frame(2,[rival(14,0,300)]),2)
 assert.equal(slow(frame(3,[rival(14,0,270)]),3),undefined)
})

test('The contact override does not chase departing rounds',()=>{
 const geo={delay:2,g:0,dx:0,dy:0,tilt:0},a={fire:true,aimX:0,aimY:.75}
 const q={link:true,x:425,y:0,d:425,u:35,v:0}
 const s={x:0,y:0,ux:0,uy:0,shots:[q]}
 assert.equal(parry(s,geo,a),a)
 const contacts=[]
 for(let d=390;d<=460;d+=5){
   const m=parry({...s,shots:[{...q,x:d,d,u:-35}]},geo,a)
   if(m!==a)contacts.push(m)
 }
 assert.ok(contacts.length&&contacts.every(r=>r.aimX>0&&Math.abs(r.aimY)<1e-10))
})

test('The recording path preserves the original public policy and timing on every screen mode',()=>{
 const cfg=screenConfig()
 let data=0
 for(const [i,condition] of cfg.modes.entries()){
   const task={seed:seed+i,seat:i%2,enemy:'Ranger',actor:'Record',condition}
   const control=screen(task,cfg)
   const replay=run(task,{Record:{...c.pilot,glint:{mode:'record'}}},c.train,cfg.limit)
   for(const key of ['ticks','hp','result'])assert.deepEqual(replay[key],control[key])
   assert.equal(replay.sample.changed,0)
   data+=replay.sample.rows.length
 }
 assert.ok(data>0)
})

test('Retry, metadata and camera tick translation do not alter Glint decisions',()=>{
 const make=()=>createGlint(weights.Relay,3000,()=>({dx:1,dy:0,fire:true,aimX:.52,aimY:0}))
 const a=make(),b=make()
 for(let t=0;t<130;t++){
   const entities=[rival(14,20,Math.round(665-travel(t%16)))]
   if(t%16===2)entities.push({...rival(14,68,0),color:2})
   const f=frame(t,entities),g={...f,tick:t+451,get enemy(){throw Error('name')},get seed(){throw Error('seed')}}
   const action=a(f)
   assert.deepEqual(b(g),action)
   assert.deepEqual(b(g),action)
   assert.ok(Math.abs(action.aimX)<=1&&Math.abs(action.aimY)<=1)
 }
 assert.deepEqual(a.sample(),b.sample())
 assert.ok(a.sample().active>0)
})

test('Model hash, Torch parity and held data account for all pilot labels',()=>{
 assert.equal(signature(c),fit.hash)
 const network=compile(model)
 const {x,p}=fit.report.reference
 const y=network(x),z=network(reflect(x))
 assert.ok(y.every((v,i)=>Math.abs(v-p[i])<1e-6&&Math.abs(v-z[16-i])<1e-12))
 assert.equal(fit.by.all.n,fit.by.cropped.n+fit.by.visible.n+fit.by.hidden.n)
 assert.equal(fit.usage.labels,Object.values(fit.report.sizes).reduce((a,b)=>a+b,0))
 assert.deepEqual(training(c,0,512),[...training(c,0,50),...training(c,50,462)])
 assert.ok(file('source').means[1]<file('source').means[3])
})

test('The scored panels use disjoint starts and reproduce the retained aiming policy',()=>{
 const starts=new Set()
 function fresh(seed){
   assert.ok(seed>=1380000000&&seed<1390000000)
   assert.ok(!starts.has(seed))
   starts.add(seed)
 }
 for(const id of ['screen','ranger','source']){
   const q=file(id)
   for(const g of q.records??q.rows)if(!g.seat)fresh(g.seed)
 }
 for(let i=0;i<c.starts;i++)fresh(c.seed+i)
 for(const id of ['development','near','confirmation','known']){
   const q=file(id)
   assert.equal(q.hash,fit.hash)
   const length=2*q.n*q.tasks.length
   for(const name of Object.keys(q.games))assert.equal(expand(q,name).length,length)
   assert.equal(q.usage.jobs,Object.keys(q.games).length*length)
   for(const task of q.tasks){
     if(id==='confirmation')assert.ok(Object.hasOwn(c.held,task.enemy))
     for(let i=0;i<q.n;i++)fresh(task.seed+i)
   }
 }
 const held=file('confirmation')
 const g=expand(held,'Aim').find(q=>q.enemy==='Orbiting'&&q.condition==='arrival')
 const replay=run({...g,actor:'Aim'},weights,c.held,held.limit)
 assert.equal(g.result,replay.result)
 assert.equal(held.games.Aim.filter(g=>g>0).length,248)
 for(const id of ['Hunter','Predator']){
   const matches=name=>expand(file('near'),name).filter(q=>q.enemy===id)
   assert.deepEqual(matches('Aim'),matches('Pilot'))
 }
})

test('Broad replay verifies unchanged outcomes whenever the camera detector remained inactive',()=>{
 const a=file('screen'),b=file('repeat')
 assert.equal(a.records.length,b.results.length)
 assert.equal(b.usage.jobs,b.results.length)
 assert.equal(fit.hash,b.hash)
 for(const [i,n] of b.changed.entries())if(!n)assert.equal(a.records[i].result,b.results[i])
})
