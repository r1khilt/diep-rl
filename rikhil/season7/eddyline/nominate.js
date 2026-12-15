import {Zenith,load,write,familiar,modes} from './setup.js'
import {panel} from './panel.js'
import assert from 'node:assert/strict'
const archive=load('evolution')
assert.equal(archive.length,16)
// Repeated survival scores more than a single exceptional round. Keep
// representative departures with genuinely different sweep and lead.
const pool=new Map()
for(const {base,top} of archive)for(const [rank,{p,value}] of top.entries()){
 const key=JSON.stringify(p)
 const prev=pool.get(key)??{p,score:0}
 prev.score+=(4-rank)+.12*(value-base.value)
 pool.set(key,prev)
}
const dist=(a,b)=>Math.hypot((a.end-b.end)/140,(a.lead-b.lead)/45,(a.trust-b.trust),
  a.sweep-b.sweep,(a.push-b.push)*.6,(a.inward-b.inward)*.6,(a.stop-b.stop)/180,
  ((a.panic??0)-(b.panic??0))*.65,((a.dodge??0)-(b.dodge??0))*.65)
const winners=[load('screen').arms[12]]
for(const {p} of [...pool.values()].sort((a,b)=>b.score-a.score)){
 if(winners.every(a=>dist(a,p)>.7))winners.push(p)
 if(winners.length===6)break
}
assert.equal(winners.length,6)
write('nominees',winners)
console.log('nominees',winners.length)
panel('credit',2009330000,15,Zenith,familiar,modes,[null,...winners])
