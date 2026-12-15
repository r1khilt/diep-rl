import test from 'node:test'
import assert from 'node:assert/strict'
import {Haven2} from '../season7/sirocco/recipe.js'
import {entireField} from '../season7/sextant/panel.js'
import {match} from '../season7/polar/bench.js'
import {game,baseline,targets} from '../season7/auk/games.js'
test('Auk compact baseline is exactly Haven2',()=>{
 assert.ok(JSON.stringify(baseline)===JSON.stringify(Haven2),"Windrose composition differs from the released recipe")
 for(const [k,p] of Object.entries(targets))assert.deepEqual(p,entireField[k])
})
test('Auk stress schedule reproduces the Polar evaluator on either seat',()=>{
 const spec={players:{Haven2},bench:targets,limit:70}
 for(const condition of ['center','burst','sampled','physics'])for(const seat of [0,1]){
  const q={condition,seat,seed:1940999900,enemy:'Hunter'}
  const [v,t,x,y]=game(q,baseline,targets.Hunter,spec.limit)
  assert.deepEqual(match(spec,q,'Haven2'),[v,t,Number(x>0&&y>0),x,y])
 }
})

import {tracking} from '../season7/auk/track.js'
import {detector} from '../season7/haloaim/index.js'
import {motionMemory} from '../season7/auk/predict.js'
import {createAuk} from '../season7/auk/index.js'
import {read} from '../season6/common.js'
import {reconstruct} from '../season7/auk/audit.js'
const load=k=>read('season7/auk/'+k+'.json')
const f=(tick,radius,x)=>({tick,gridX:0,gridY:0,alive:true,entities:[{color:15,sides:1,radius,x,y:0}]})

test('Auk recognizes staggered observations without requiring a shared image',()=>{
 const observe=tracking(3000),prior=detector()
 const snaps=[f(0,10,390),f(1,10,351),f(2,14,500),f(3,14,463)]
 for(const [i,q] of snaps.entries()){
   assert.equal(prior(q),false)
   assert.equal(observe(q).paired,i===3)
 }
 const seen=tracking(3000)
 for(const q of [f(0,10,390),f(1,10,351),f(12,14,500),f(13,14,463)])assert.equal(seen(q).paired,false)
})
test('Auk motion forecast receives no future displacement on its first sighting',()=>{
 const update=motionMemory()
 const make=x=>({seen:true,x:0,y:0,t:0,edge:600,body:{t:0,x,y:42,u:2,v:0,ax:0,ay:0}})
 const predict=update(make(50))
 assert.deepEqual(predict(12,{learn:1,carry:1,curve:0}),[74,42])
 assert.equal(update({seen:false}),undefined)
})
test('Auk holds the original command on unrecognized and repeated frames',()=>{
 let calls=0
 const a={fire:true,aimX:.45,aimY:0,dx:0,dy:-1}
 const bot=createAuk({keep:true,predict:{}},3000,()=>{calls++;return a})
 for(const frame of [f(0,34,520),f(0,34,520),f(3,34,505)])assert.equal(bot(frame),a)
 assert.equal(calls,2)
 assert.equal(bot.changed(),false)
 assert.throws(()=>game({seed:1950000000,condition:'center',seat:0},baseline,targets.Hunter))
})
test('Auk rebuilds the complete local search from the starting seed',()=>reconstruct(load('search-0')))
test('Auk final model matches the frozen record on both seats',()=>{
 const packet=load('fixed')
 const auk=load('local')
 assert.deepEqual(auk,packet.players.Auk)
 const {n,limit,seed,conditions}=packet.config
 for(const condition of ['burst','sampled']){
   const index=conditions.indexOf(condition)
   for(const seat of [0,1]){
     const j=(2*index+1)*n
     assert.deepEqual(game({seed:seed+j,condition,seat},{...baseline,auk},targets.Predator,limit),packet.rows.Auk[2*j+seat])
   }
 }
})

import {confirmed,createPairAuk} from '../season7/auk/pair.js'
import {guardedGame} from '../season7/auk/guard-study.js'
import {createGuardedAuk} from '../season7/auk/guard.js'
test('Auk pair check rejects lone circles, reverse order, slow and ambiguous matches',()=>{
 function see(lead,trail,add=false){
   const lock=confirmed()
   const feed=(t,x,y,extra)=>lock({tick:t,gridX:0,gridY:0,entities:[
      ...f(t,10,x).entities,...f(t,14,y).entities,...(extra?f(t,14,474).entities:[])]})
   assert.equal(feed(0,350,500,add),false)
   return feed(1,lead,trail,false)
 }
 assert.equal(see(319,464),true)
 assert.equal(see(319,468),false)
 assert.equal(see(319,464,true),false)
 assert.equal(see(383,535),false)
 const lock=confirmed()
 assert.equal(lock(f(1,14,500)),false)
 assert.equal(lock(f(2,14,465)),false)
})
test('Auk both supplemental wrappers independently replay a held-out start',()=>{
 for(const [name,wrap] of [['guard-',createGuardedAuk],['pair-',createPairAuk]]){
   const d=load(name+'fixed')
   for(const seat of [0,1]){
    const q={condition:'center',seed:d.config.seed,seat}
    assert.deepEqual(guardedGame(q,load('local'),targets.Hunter,1500,wrap),d.rows.Auk[seat])
   }
 }
})
