import test from 'node:test'
import assert from 'node:assert/strict'
import {players,hashes,screen,transfer,held,group,load,half} from './recipe.js'
import {spec,schedule} from './run.js'
import {select,analyze} from './study.js'
import {createAgent} from '../../../season4/agents.js'

test('matched Rapid and Dual builds use identical allocations at each speed',()=>{
 for(const speed of [3,4,5]){
  const r=players['Rapid'+speed],d=players['Dual'+speed]
  assert.equal(r.build.stats[4],speed)
  assert.deepEqual(r.build,d.build)
  assert.deepEqual(r.trim,d.trim)
  assert.equal(typeof createAgent(d,4000),'function')
 }
})
test('disjoint held opponents cover all three groups',()=>{
 const ids=new Set(Object.values(hashes(screen.bench)))
 assert.equal(ids.size,12)
 assert.equal(Object.keys(held).length,36)
 for(const k of Object.values(hashes(held)))assert.ok(!ids.has(k))
 for(const k of ['Mirror','Factory','Hard'])assert.ok(Object.keys(held).some(j=>group(j)===k))
})
test('freeze selection from the development rows',()=>{
 const data=load('screen')
 assert.deepEqual(spec(screen),data.config)
 const choice=select(data)
 assert.deepEqual(choice,load('choice'))
 const {main,shift}=transfer(choice.winner)
 assert.deepEqual(Object.keys(main.actors),['Rapid5','Dual5','Armor',choice.winner])
 assert.deepEqual(main.modes,half)
 assert.ok(shift.modes.every(q=>!screen.modes.includes(q)))
})
test('all fixture seeds respect the allocation, seat pairing and disjoint starts',()=>{
 const seen=new Set()
 for(const panel of [screen,...Object.values(transfer(load('choice').winner))]){
  const slots=schedule(spec(panel))
  for(let i=0;i<slots.length;i+=2){
   assert.deepEqual({...slots[i],seat:1},slots[i+1])
   assert.ok(!seen.has(slots[i].seed));seen.add(slots[i].seed)
  }
 }
 assert.throws(()=>spec({...screen,seed:2142999999}))
 assert.throws(()=>spec({...screen,seed:2143499999}))
})
test('the overall contrast weights each family equally',()=>{
 const c=transfer(load('choice').winner).main
 const config=spec({...c,modes:['half'],n:1})
 const rows=schedule(config).map(q=>[[0],[0],[0],[group(q.enemy)==='Factory'?1:0]])
 const result=analyze({config,rows})[load('choice').winner].Overall
 assert.ok(Math.abs(result.delta.Rapid5.mean-1/6)<1e-8)
 assert.notEqual(result.mean,result.balanced)
})
