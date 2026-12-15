import test from 'node:test'
import assert from 'node:assert/strict'
import {fit} from '../season7/arcade/train.js'
import {choose,aim} from '../season7/arcade/index.js'
import {train,play} from '../season7/arcade/game.js'
import {variant,mutate} from '../season7/arcade/evolve.js'
import {rng} from '../sim/engine.js'
test('Arcade ridge estimates paired advantages even with collinear features',()=>{
 const rows=Array.from({length:100},(_,i)=>({x:[1,i%2,i%2],y:i%2?[0,1,0,0]:[0,0,1,0]}))
 const model=fit(rows,1)
 assert.equal(choose(model,[1,1,1]),1)
 assert.equal(choose(model,[1,0,0]),2)
 assert.equal(choose(fit(rows.map(r=>({...r,y:[1,1,1,1]}))),[1,1,1]),0)
})
test('Arcade aim respects inactive half-rate slots',()=>{
 const a={dx:0,dy:1,fire:true}
 assert.equal(aim({d:400},{t:35,c:{half:true,times:[0],period:16,offset:4}},null,a,.5),a)
})
test('Arcade matched prefix agrees across actions and repeats',()=>{
 const q={seed:1690000050,seat:1,condition:'half',enemy:'Polar'}
 const gs=[0,1,2,3,0].map(fixed=>play(q,train.Polar,{fixed},250))
 assert.deepEqual(gs[0],gs[4])
 for(const g of gs)assert.deepEqual(g.decision,gs[0].decision)
 if(gs[0].decision)assert.ok(gs[0].decision.x.every(Number.isFinite))
})
test('Arcade adversaries instantiate both legal controllers',()=>{
 for(const name of ['Coast','Solstice']){
   const p=mutate({gap:300,drive:2,slide:.5,turn:24,margin:12,avoid:4,hold:1},rng(1690000043))
   const b=variant(name,p)
   assert.equal(b.build.tank,42)
   const g=play({seed:1690000068,condition:'burst',enemy:name,seat:0},b,{fixed:0},30)
   assert.equal(g.ticks,30)
 }
})
