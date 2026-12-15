import test from 'node:test'
import assert from 'node:assert/strict'
import {acceleration} from '../season7/osprey/escort.js'
import {run} from '../season7/osprey/games.js'
import {child,train} from '../season7/osprey/run.js'
import {rank} from '../season7/osprey/train.js'
import {z} from '../season7/builds.js'

test('Factory steering changes from retreat to orbit to approach',()=>{
 for(const [x,want] of [[100,[-1,0]],[500,[0,1]],[900,[1,0]]])
  assert.deepEqual(acceleration(x*z,0).map(v=>v+0),want)
})
test('Osprey selection reconstructs from raw games',()=>{
 for(const name of ['select','escort']){
  const {players,data,selected}=child('osprey/'+name)
  const winner=rank(data,players).find(q=>players[q.id].osprey)
  assert.deepEqual(selected,players[winner.id])
  assert.deepEqual(selected.build.stats,[5,7,7,7,7,0,0,0])
 }
})
test('Osprey replays a complete paired start and rejects other seed ranges',()=>{
 const {players,data}=child('osprey/escort')
 const match={actor:'Late',enemy:'Equinox',condition:'standard',seed:data.seed}
 for(const seat of [0,1]){
  const r=run({...match,seat},players,train,data.limit)
  assert.deepEqual([r.result,r.ticks,...r.hp],data.rows.Late[seat])
 }
 assert.throws(()=>run({...match,seat:0,seed:1650000000},players,train,50),/Invalid/)
})
test('Gate preserves the fallback against the two drone rivals',()=>{
 const {players,data}=child('osprey/gated')
 assert.deepEqual(players.Gate,child('osprey/local'))
 for(const [i,g] of data.rows.Gate.entries()){
   const enemy=data.enemies[Math.floor(i/(2*data.n))%data.enemies.length]
   if(['Atlas','Maple'].includes(enemy))assert.deepEqual(g,data.rows.Early[i])
 }
})
