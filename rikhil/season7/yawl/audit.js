import assert from 'node:assert/strict'
import {file,schedule,targets,baseline} from './games.js'
import {report,others,fresh,selected} from './verify.js'
import {read,save} from '../../season6/common.js'
import {modes} from '../polar/bench.js'
import {modes as dev,pilots} from './scout.js'
import {rivals} from '../orrery/recipe.js'
import {digest} from '../matched.js'
import {entireField} from '../sextant/panel.js'
export function audit(){
 const starts=new Set(),out={Variable:digest(baseline),jobs:0,ticks:0,timedJobs:0,ms:0,panels:{}}
 function mark(seed,seat){
  assert.ok(seed>=1990000000&&seed<2000000000)
  const key=seed+'/'+seat
  assert.ok(!starts.has(key))
  starts.add(key)
 }
 for(const [name,start] of [['scout',1990010000],['refined',1990020000]]){
  const data=read(file(name))
  assert.deepEqual(Object.keys(data),Object.keys({...entireField,...pilots}))
  let seed=start
  for(const row of Object.values(data)){
   assert.equal(row.length,dev.length*2)
   for(const [i,g] of row.entries()){
    assert.equal(g[0],seed);mark(seed,i%2);seed+=i%2
    out.jobs++;out.ticks+=g[2]
   }
  }
 }
 const all=Object.keys(modes)
 const local=read(file('local'))
 assert.deepEqual(local,selected())
 const weights=read(file('weights'))
 for(const [name,seed,bench,conditions,n] of [
  ['train',1990110000,rivals(Object.keys(targets),1990100000,4,true,targets),dev,2],
  ['trials',1990210000,rivals(Object.keys(targets),1990200000,3,true,targets),dev,2],
  ['fixed',1990310000,targets,all,5],
  ['fresh',1990320000,fresh(),all,2],
  ['other',1990330000,others,['center','sampled','burst','physics'],1]
 ]){
  const data=read(file(name)),{config,players,rows,usage}=data
  assert.deepEqual(config,{seed,conditions,n,enemies:Object.keys(bench),limit:1500})
  if(name==='trials')assert.deepEqual(players.Learned.weights,weights)
  if(players.Yawl)assert.deepEqual(players.Yawl,local)
  const slots=schedule(config)
  for(const q of slots)mark(q.seed,q.seat)
  assert.deepEqual(Object.keys(players),Object.keys(rows))
  for(const row of Object.values(rows))assert.equal(row.length,slots.length)
  const games=Object.values(rows).flat()
  assert.equal(games.length,usage.jobs)
  assert.equal(games.reduce((a,g)=>a+g[1],0),usage.ticks)
  for(const [r,t,a,b] of games){
   assert.equal(r,Number(a>0)-Number(b>0));assert.ok(t>0&&t<=1500)
  }
  out.jobs+=usage.jobs;out.ticks+=usage.ticks;out.timedJobs+=usage.jobs;out.ms+=usage.ms
  out.panels[name]=report(data)
 }
 const cost=read(file('cost'))
 for(const k of ['Variable','Yawl'])assert.equal(cost.median[k],cost.groups.all[k].toSorted((a,b)=>a-b)[3])
 out.cost={frames:cost.frames,median:cost.median}
 return out
}
if(import.meta.main){
 const packet=audit()
 save(file('audit'),packet)
 const {panels,...counts}=packet
 console.log(counts)
}
