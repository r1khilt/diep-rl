// A separate adversary search against Windrose alone. Rudder is frozen
// before either Triplet line is trained. Hold fresh starts for comparison.
import {read,save} from '../../season6/common.js'
import {rng} from '../../sim/engine.js'
import {roster} from '../equinox/recipe.js'
import {mutate} from '../wild/shards.js'
import {opening} from '../wild/field.js'
import {schedule,play} from './game.js'
import {arms} from './search.js'
import {summarizePairs} from './verify.js'
import {summarize} from '../league.js'
import assert from 'node:assert/strict'

const model=read('season7/rudder/local.json')
assert.ok(model.regular&&model.sampled&&model.irregular)
const challengers={},history=[],train={jobs:0,ticks:0}
const r=rng(1757010000)
for(const [i,w] of [roster.Triplet,opening(2,2),opening(2,1)].entries()){
 let parent=w
 for(let g=0;g<4;g++){
   const seed=1757020000+1000*i+100*g
   const players=[parent,...Array.from({length:5},()=>mutate(parent,'focus',r,1.2-g*.16))]
   const rows=players.map(()=>[])
   for(const q of schedule(seed,2,{Triplet:w},['center','open','short','near','burst'])){
     for(const [j,b] of players.entries()){
       const game=play(q,b,arms.Keep)
       rows[j].push(game)
       train.jobs++
       train.ticks+=game.ticks
     }
   }
   const fitness=rows.map(gs=>gs.reduce((s,q)=>s-q.result+.12*(q.hp[1]-q.hp[0])/178,0))
   const idx=fitness.indexOf(Math.max(...fitness))
   history.push({i,g,idx,fitness,baseline:summarize(rows[0]),selected:summarize(rows[idx])})
   console.log(i,g,idx,fitness[idx])
   parent=players[idx]
 }
 challengers['Counter'+i]=parent
}
const records={Windrose:[],Rudder:[]}
const conditions=['center','open','arena','clean','short','burst','loss','sampled','half','far']
for(const q of schedule(1757500000,12,challengers,conditions)){
 const b=challengers[q.enemy]
 records.Windrose.push(play(q,b,arms.Keep))
 records.Rudder.push(play(q,b,model))
}
const stats=summarizePairs(records)
const rows=Object.values(records).flat()
const usage={jobs:rows.length,ticks:rows.reduce((s,q)=>s+q.ticks,0)}
save('runs/s7/rudder-challenge.json',records)
save('season7/rudder/challenge.json',{history,challengers,train,usage,stats})
console.log(train,usage,stats.all)
