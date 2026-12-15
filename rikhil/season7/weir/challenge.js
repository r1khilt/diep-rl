// New opposing lines selected solely for results against frozen Haven2.
import {read,save} from '../../season6/common.js'
import {rng} from '../../sim/engine.js'
import {roster} from '../equinox/recipe.js'
import {mutate} from '../wild/shards.js'
import {opening} from '../wild/field.js'
import {schedule,play} from './game.js'
import {evaluate} from './verify.js'
import {summarize} from '../league.js'
const model=read('season7/weir/selected.json')
const challengers={},history=[],train={jobs:0,ticks:0}
const r=rng(1937100000)
for(const [i,w] of [roster.GunnerTrapper,opening(32,1),opening(32,2)].entries()){
 let parent=w
 for(let g=0;g<5;g++){
   const seed=1937200000+1000*i+100*g
   const players=[parent,...Array.from({length:5},()=>mutate(parent,'lattice',r,1.2-g*.14))]
   const rows=players.map(()=>[])
   for(const q of schedule(seed,2,{GunnerTrapper:w},['open','jitter','short','sampled','burst'])){
     for(const [j,b] of players.entries()){
       const game=play(q,b,{keep:true})
       rows[j].push(game)
       train.jobs++
       train.ticks+=game.ticks
     }
   }
   const fitness=rows.map(gs=>gs.reduce((s,q)=>s-q.result+.17*(q.hp[1]-q.hp[0])/178,0))
   const idx=fitness.indexOf(Math.max(...fitness))
   history.push({i,g,idx,fitness,baseline:summarize(rows[0]),selected:summarize(rows[idx])})
   console.log(i,g,idx,fitness[idx])
   parent=players[idx]
 }
 challengers['Counter'+i]=parent
}
const result=evaluate(model,1937500000,15,challengers,['center','physics','arena','clean','short','burst','loss','sampled','half','far','jitter','uneven'],'challenge')
save('season7/weir/challenge.json',{history,challengers,train,...result})
