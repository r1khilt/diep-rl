import test from 'node:test'
import assert from 'node:assert/strict'
import {createPrismArc,fan} from '../season7/prismarc/index.js'
import {generate,ranking} from '../season7/prismarc/learn.js'
import {experts,play,reference,train} from '../season7/prismarc/game.js'
import {duel} from '../season6/duel.js'
const body={color:15,sides:1,radius:34,x:450,y:0}
function frame(t,g){
 const entities=[body]
 if(g===0)entities.push({...body,x:385,radius:14})
 else if(g)for(const sign of [-1,1])entities.push({...body,radius:10,x:450-55*Math.cos(g*Math.PI/12),y:sign*55*Math.sin(g*Math.PI/12)})
 return {tick:t,alive:true,gridX:0,gridY:0,entities}
}
test('PrismArc fan needs center and two distinct observed fan angles',()=>{
 const observe=fan()
 assert.equal(observe(frame(1,1)),false)
 assert.equal(observe(frame(4,1)),false)
 assert.equal(observe(frame(7,0)),false)
 assert.equal(observe(frame(10,2)),true)
 assert.equal(observe(frame(88,2)),false)
})
test('PrismArc leaves the pilot untouched before detection and ignores repeats',()=>{
 generate(1)
 const a={dx:0,dy:0,aimX:.5,aimY:0,fire:true}
 let calls=0
 const bot=createPrismArc({experts,rules:{regular:'C0',gaps:'Keep'}},3000,()=>{calls++;return a})
 for(let t=0;t<=25;t++){
   const f=frame(t,t%3)
   const out=bot(f)
   assert.equal(out,bot(f))
   if(t<24)assert.equal(out,a)
   assert.equal(out.aimX,a.aimX)
 }
 assert.equal(calls,26)
 assert.deepEqual(bot.sample(),{at:24,id:'C0'})
})
test('PrismArc frozen control matches original dispatch',()=>{
 const q={seed:1630000078,condition:'center',enemy:'Polar',seat:1}
 const g=play(q,train.Polar,{fixed:'Keep'},300)
 const expected=duel({...q,condition:'standard',policies:[reference,train.Polar],limit:300})
 for(const k of ['result','hp','ticks','timeout'])assert.deepEqual(g[k],expected[k])
 assert.equal(ranking({pilot:[g]})[0].name,'pilot')
})
