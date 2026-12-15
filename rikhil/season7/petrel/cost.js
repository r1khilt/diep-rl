import assert from 'node:assert/strict'
import {measure} from '../polar/cost.js'
import {Vortex,file,play,actor,targets,subset,createAgent} from './game.js'
import {createPlayable} from './playable.js'
import {read,save} from '../../season6/common.js'
const Petrel=read(file('model'))
const enemies={...subset([...targets,'Rocketeer','Factory','Overlord']),Mirror:Vortex}
const tapes=[]
for(const condition of ['burst','sampled','lag1','thin','center'])for(const [enemy,b] of Object.entries(enemies)){
 const q={condition,enemy,seat:tapes.length%2,seed:2144250000+tapes.length}
 const tape={...q,frames:[]}
 const result=play(q,b,null,600,tape)
 tape.ticks=result.ticks
 tapes.push(tape)
}
const verification=[]
for(const {condition,enemy,frames,side} of tapes){
 const a=createAgent(Vortex,side),b=createPlayable(Vortex,side,createAgent)
 let changed=0,protectedFrames=0
 for(const f of frames){
   const plain=a(f),test=b(f)
   const {arc,mirror,luff}=b.report()
   const protectedNow=arc||mirror||!!luff
   if(protectedNow)protectedFrames++
   if(protectedNow||!['lag1','thin'].includes(condition))assert.deepEqual(test,plain)
   if(test.aimX!==plain.aimX||test.aimY!==plain.aimY)changed++
   assert.deepEqual({...test,aimX:plain.aimX,aimY:plain.aimY},plain)
 }
 verification.push({enemy,condition,protectedFrames,changed})
}
const result=measure(tapes,{Vortex:null,Frozen:{frozen:true},Petrel},7,actor)
save(file('cost'),{verification,...result})
console.log(result.frames,result.results)
