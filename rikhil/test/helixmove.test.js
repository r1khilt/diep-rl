import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {Solstice} from '../season7/solstice/recipe.js'
import {createHelix} from '../season7/helixmove/index.js'
import {config} from '../season7/helixmove/config.js'
import {valid,train} from '../season7/helixmove/fit.js'
import {vector,decide} from '../season7/helixmove/critic.js'
import {analyze,path} from '../season7/helixmove/validate.js'
import {pack} from '../season7/helixmove/shard.js'

const q=(x,y,radius)=>({x,y,radius,color:15,sides:1})
const frame=i=>({tick:i,alive:true,gridX:0,gridY:0,healthFraction:1,
 entities:[q(350,0,34),q(290,0,14),q(300,-28,10),q(300,28,10)]})
const action={dx:-1,dy:0,aimX:.3,aimY:-.1,fire:true}
test('Helix movement impulse ends after eight ticks and preserves aim and fire',()=>{
 let calls=0
 const act=createHelix({...Solstice,helix:{id:2,start:6}},3000,()=>{calls++;return action})
 for(let i=0;i<60;i++){
   const f=frame(i),a=act(f)
   assert.equal(act(f),a)
   assert.equal(a.dx,i>=6&&i<14?1:-1)
   for(const k of ['aimX','aimY','fire'])assert.equal(a[k],action[k])
 }
 assert.equal(calls,60)
 assert.equal(act.sample().windows,1)
 assert.equal(act.sample().changes,8)
})
test('Helix drops out on camera gaps and missing fan cues',()=>{
 for(const gap of [false,true]){
   const act=createHelix({...Solstice,helix:{id:2,start:6,period:32}},3000,()=>action)
   for(let i=0;i<100;i++){
     const f=frame(gap?i*2:i)
     if(!gap)f.entities.pop()
     assert.equal(act(f),action)
   }
   assert.equal(act.sample().windows,0)
 }
})
test('Helix critic is reflection invariant and abstains on equal scores',()=>{
 const f=read(path+'pilot.json').rows.find(r=>r.features).features
 const flip=f.map((v,i)=>[4,6,8,12,15,19,24,29].includes(i)?-v:v)
 for(let i=1;i<=3;i++)
   assert.deepEqual(vector(f,i).map(x=>x||0),vector(flip,i).map(x=>x||0))
 assert.equal(decide(vector(f,1).map(()=>0),f),0)
})
test('Helix rollout packing rejects different prefixes and changed no-op outcomes',()=>{
 const job={seed:1500000001,seat:0,enemy:'A',condition:'standard',start:25}
 const result={sample:{changes:0,log:{t:25,features:[1]}},marks:[0,0,0],hp:[120,120],result:0,ticks:196}
 const jobs=Array(4).fill(job),rows=jobs.map(()=>structuredClone(result))
 assert.equal(pack(jobs,rows).length,1)
 rows[1].sample.log.t++
 assert.throws(()=>pack(jobs,rows))
 rows[1].sample.log.t--
 rows[1].hp[0]--
 assert.throws(()=>pack(jobs,rows))
})
test('Helix reconstructs the local critic and negative control from raw outcomes',()=>{
 const data=read(path+'pilot.json'),c=config('pilot')
 const rows=valid(data,c)
 assert.equal(rows.length,212)
 assert.deepEqual({stage:'pilot',...train(rows)},read(path+'fit-pilot.json'))
 data.rows[0].seat=1
 assert.throws(()=>valid(data,c))
})
test('Helix paired pilot games retain every start and seat',()=>{
 const fit=read(path+'fit-pilot.json'),data=read(path+'dev-pilot.json')
 const s=analyze(data,fit)
 assert.deepEqual(s.all.Helix.wdl,[13,45,22])
 assert.equal(s.all.Solstice.delta.starts,40)
 data.rows.Helix.pop()
 assert.throws(()=>analyze(data,fit))
})
test('Helix health gate uses the delivered self HUD fraction strictly below 35%',()=>{
 const act=createHelix({...Solstice,helix:{id:2,health:.35,start:24,period:16}},3000,()=>action)
 for(let i=0;i<60;i++){
   const healthFraction=i===30?.34:.35
   const a=act({...frame(i),healthFraction})
   assert.equal(a.dx,i>=30&&i<38?1:-1)
 }
 assert.equal(act.sample().windows,1)
})
test('Helix rescue panel and nonmirror negative control',()=>{
 const fit=read(path+'fit-pilot.json')
 const rescue=analyze(read(path+'rescue-pilot.json'),fit)
 assert.deepEqual(rescue.all.Helix.wdl,[29,46,21])
 const off=read(path+'off-pilot.json')
 assert.deepEqual(off.rows.Helix,off.rows.Solstice)
 assert.equal(analyze(off,fit).all.Helix.windows,0)
})
test('Helix local repeat preserves both controls and every start',()=>{
 const fit=read(path+'fit-pilot.json')
 const repeat=analyze(read(path+'repeat-pilot.json'),fit)
 assert.equal(repeat.all.Solstice.delta.starts,80)
 assert.deepEqual(repeat.all.Helix.wdl,[34,88,38])
 assert.deepEqual(repeat.all.Shuffled.wdl,[32,90,38])
})

test('Helix reconstructs the cloud fit and independent mirror test',()=>{
 const c=config('cloud'),data=read(path+'cloud.json'),fit=read(path+'fit-cloud.json')
 const rows=valid(data,c)
 assert.equal(rows.length,3336)
 assert.deepEqual({stage:'cloud',...train(rows)},fit)
 const testData=read(path+'test-cloud.json'),summary=analyze(testData,fit)
 assert.deepEqual(summary.all.Helix.wdl,[83,62,47])
 assert.equal(summary.all.Solstice.delta.starts,96)
 assert.equal(summary.all.Shuffled.delta.starts,96)
 assert.equal(summary.all.Helix.changes,378)
 for(const enemy of ['Orbitals','Breakwater'])assert.ok(!Object.hasOwn(c.bench,enemy))
})
