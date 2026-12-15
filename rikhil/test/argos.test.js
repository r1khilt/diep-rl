import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {regression} from '../season7/argos/lead.js'
import {join,fit} from '../season7/argos/fit.js'
import {controller} from '../season7/argos/policy.js'
import {choose,controls,createArgos} from '../season7/argos/index.js'
const load=k=>read('season7/argos/'+k+'.json')
const rows=join(load('train'),load('aim')),evaluation=load('test')

test('Argos regenerates the frozen selector from paired training results',()=>{
 assert.equal(rows.length,288)
 assert.deepEqual(load('model'),{tree:fit(rows),fixed:fit(rows,0),end:fit(load("late"),1)})
})
test('Argos terminal labels, seat pairing, model choices and seed separation',()=>{
 assert.equal(evaluation.length,240)
 for(const [data,first,n] of [[rows,1798900000,13],[evaluation,1798950000,controls.length]]){
   data.forEach(({seed,seat,x,late,out},i)=>{
     assert.equal(seed,first+(i>>1))
     assert.equal(seat,i%2)
     assert.equal(out.length,n)
     assert.ok(!x||x.length===10&&x.every(Number.isFinite))
     out.forEach(([score,ticks,a,b,moved,arm],j)=>{
       assert.equal(score,+(a>0)-+(b>0))
       assert.ok(ticks>0&&ticks<=1500&&moved<=ticks&&moved>=0)
       const early=!x?0:data===rows?j:controls[j](x)
       const rush=data===evaluation&&!early&&late&&controls[j].rush?.(late)
       assert.equal(arm,rush?12+rush:early)
       if(!arm)assert.deepEqual(out[j],out[0])
     })
   })
 }
})
test('online regression can reverse an incorrect prior',()=>{
 const fit=regression(2)
 assert.ok(fit.predict([1,0])>0)
 for(let i=0;i<150;i++)fit.train([2,0],-2)
 assert.ok(fit.predict([1,0])<-.9)
})
test('no frame gaps or absent mirror signatures can trigger an initial option',()=>{
 const a={fire:true,dx:1,dy:0}
 for(const step of [1,2]){
   const bot=controller(()=>a,()=>assert.fail(),3000)
   for(let tick=0;tick<80;tick+=step){
     const f={tick,alive:true,entities:[{color:15,radius:34,sides:1,x:400,y:0}]}
     assert.equal(bot(f),a)
     assert.equal(bot(f),a)
   }
 }
 assert.throws(()=>createArgos({},3000,()=>{}))
})
test('timing tapes balanced',()=>{
 const times=load('cost')
 assert.equal(times.length,60)
 for(const {seed,n,us} of times){
   assert.ok(seed>=1798990000&&seed<1798990006&&us>0)
   assert.equal(times.filter(t=>t.seed===seed&&t.n===n).length,10)
 }
})

import {comparison,ledger} from '../season7/argos/comparison.js'
test('The public schedule preserves seat order and excludes copied controls from the count',()=>{
  const {games,step}=comparison()
  const totals=Object.values(ledger())
  assert.equal(totals.reduce((s,v)=>s+v.jobs,0),4936)
  assert.equal(totals.reduce((s,v)=>s+v.ticks,0),4329511)
  for(const [k,w,l] of [['Argos',125,13],['Lumen',115,11]]){
    const g=games[k]
    assert.equal(g[2].seed-g[0].seed,step)
    assert.equal(g.filter(v=>v.result===1).length,w)
    assert.equal(g.filter(v=>v.result===-1).length,l)
  }
  const bad=structuredClone(evaluation)
  bad[1].seed++
  assert.throws(()=>comparison(bad))
})
