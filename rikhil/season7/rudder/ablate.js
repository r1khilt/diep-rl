// Replay original Turnstile and its deferred version inside Windrose.
// The two main arms are read from verification and never double counted.
import {read,save} from '../../season6/common.js'
import {duel} from '../../season6/duel.js'
import {stress} from '../transfer/stress.js'
import {modes} from '../polar/bench.js'
import {roster} from '../equinox/recipe.js'
import {reference} from './game.js'
import {variants} from './fit.js'
import {interval} from '../stats.js'
import {summarize} from '../league.js'
import assert from 'node:assert/strict'

const verify=read('runs/s7/rudder-verify.json')
const enemies={Triplet:roster.Triplet,...variants(1755000000,7)}
const keys=['Windrose','Rudder']
const records=Object.fromEntries(keys.map(k=>[k,verify[k].filter(q=>q.seed%2===0)]))
const usage={jobs:0,ticks:0},results={}
for(const [name,fixed] of [['Original',1],['Deferred',2]]){
 const pilot={...reference,switchback:{...reference.switchback,fixed}}
 const games=[]
 for(const {seed,seat,condition,enemy} of records.Windrose){
   assert.ok(seed>=1756000000&&seed<1757000000)
   const cfg=modes[condition]
   const run=cfg.transport?stress:duel
   const q=run({seed,seat,...cfg,policies:[pilot,enemies[enemy]],limit:1500})
   games.push({seed,seat,condition,enemy,result:q.result,ticks:q.ticks,timeout:q.timeout})
   usage.jobs++;usage.ticks+=q.ticks
 }
 results[name]={...summarize(games),rudderMinus:interval(records.Rudder,games,4000,1750000000)}
 console.log(name,results[name])
}
for(const k of keys)results[k]=summarize(records[k])
save('season7/rudder/ablation.json',{usage,results})
