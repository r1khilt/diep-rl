import {existsSync} from 'node:fs'
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {file} from './game.js'
const ledger={}
const rows=k=>read(file(k))
function add(name,gs){
 const keys=new Map()
 for(const g of gs){
   const key=[g.seed,g.condition,g.enemy].join('/')
   if(!keys.has(key))keys.set(key,[0,0])
   keys.get(key)[g.seat]++
   assert.equal(g.result,+(g.hp[0]>0)-+(g.hp[1]>0))
 }
 for(const [a,b] of keys.values())assert.equal(a,b)
 ledger[name]={games:gs.length,ticks:gs.reduce((s,g)=>s+g.ticks,0)}
}
add('survey',rows('survey').flatMap(Object.values))
add('negatives',rows('negatives'))
for(const k of ['screen','select','close'])add(k,Object.values(rows(k+'-rows')).flat())
for(const k of ['negative','confirm','strict-negative','strict-confirm'])add(k,rows(k+'-rows').flatMap(Object.values))
if(existsSync(file('strict-confirm-duplicates'))){
 for(const k of ['strict-negative','strict-confirm'])add(k+'Duplicate',rows(k+'-duplicates'))
 ledger.repeatedBooster={games:1,ticks:rows('booster').ticks}
}
ledger.boosterReplay={games:1,ticks:rows('booster').ticks}
const gs=Object.values(ledger)
const stats={ledger,games:gs.reduce((s,g)=>s+g.games,0),ticks:gs.reduce((s,g)=>s+g.ticks,0)}
save(file('report'),stats)
console.log(stats)
