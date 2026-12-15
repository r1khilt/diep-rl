import {createEstrel} from './index.js'
import {game,train,schedule,load,file} from './games.js'
import {conditions} from './qualify.js'
import {save} from '../../season6/common.js'
import assert from 'node:assert/strict'
const clips=[],players={School:{},Estrel:load('local')}
let frames=0
for(const q of schedule({conditions,bench:train,n:1,seed:1793600000})){
 const clip={rows:[]}
 game(q,{},train[q.enemy],{tap(f,a,side){
  clip.side=side;clip.rows.push(structuredClone([f,a]));frames++
 }})
 const model=createEstrel({},clip.side)
 for(const [f,a] of clip.rows)assert.deepEqual(model(f),a)
 clips.push(clip)
}
const us={School:[],Estrel:[]}
for(let i=0;i<9;i++){
 const order=Object.keys(players)
 if(i%2)order.reverse()
 for(const k of order){
  let ms=0
  for(const clip of clips){
   const play=createEstrel(players[k],clip.side)
   const t=performance.now()
   for(const [f] of clip.rows)play(f)
   ms+=performance.now()-t
  }
  if(i>=2)us[k].push(ms*1000/frames)
 }
}
const median=Object.fromEntries(Object.entries(us).map(([k,a])=>[k,[...a].sort((a,b)=>a-b)[3]]))
console.log(median)
save(file('cost'),{clips:clips.length,frames,us,median,node:process.version,arch:process.arch})
