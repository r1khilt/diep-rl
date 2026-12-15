// Freeze architecture and options before any independent evaluation.
import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {rng} from '../../sim/engine.js'
import {mutate} from '../wild/shards.js'
import {digest} from '../matched.js'

export const Vortex=read('models/vortex.json')
assert.equal(digest(Vortex),'0d8e4f28ba2a0f1d6b60f63cf6f8880158d47956d53c3c5ed9cca721268839f2')
export const wrap=undertow2=>({build:Vortex.build,pilot:Vortex,undertow2})
export const Linear=wrap({aim:true,linear:true})
export const Echo=wrap({aim:true})
export const Joint=wrap({aim:true,move:1})
export const Pursue=wrap({aim:true,linear:true,move:1})
export const Weave=wrap({aim:true,move:2})
const Gunner=read('season7/wild/first-wave.json').roster[32]
const seen=new Set([digest(Gunner)])
function variants(seed,n){
 const pool={}
 for(let j=0;Object.keys(pool).length<n;j++){
   assert.ok(j<100)
   const w=mutate(Gunner,'lattice',rng(seed+j),.65+.25*(j%4))
   if(seen.has(digest(w)))continue
   seen.add(digest(w))
   pool['G'+(seed+j)]=w
 }
 return pool
}
const main={Vortex,Linear,Echo,Joint}
const trial=(seed,n,bench,conditions,players=main)=>({seed,n,bench,conditions,players,limit:1500})
export const panels={
  pursuit:trial(1795700000,40,{Gunner,...variants(1795981000,9)},
    ['burst','uneven','loss','jitter','short'],{...main,Pursue,Weave}),
  spacing:trial(1795710000,64,variants(1795982000,12),['sampled','far','half','near']),
  pressure:trial(1795720000,28,variants(1795983000,12),
    ['burst','uneven','jitter','loss','short','sampled','far','half','near'])
}

if(import.meta.main){
  const {experiment}=await import('../polar/experiment.js')
  await experiment('undertow2',panels)
}
