import {load,hashes,game,schedule} from './games.js'
import {learning,unseen} from './panel.js'
import {shortlist,tune} from './train.js'
import {design,search} from './search.js'
import {lineup,variants} from './evaluate.js'
import {features,choose} from './context.js'
import assert from 'node:assert/strict'
export function selection(){
 const data=load('paired'),xs=load('contexts')
 assert.deepEqual(search(true),load('search'))
 assert.deepEqual(shortlist(),data.spec.players)
 assert.equal(xs.length,data.rows.Restored.length)
 const {scores,policy}=tune(data,xs)
 assert.deepEqual(scores,load('cv'))
 assert.deepEqual({policy},load('local'))
 assert.ok(Object.values(policy.arms).every(p=>p.residual.start>=20))
}
export function verify(replay='none'){
 selection()
 const seen=new Set(),sum={games:0,ticks:0,ms:0,replayed:0}
 const xs=load('contexts')
 for(const key of ['screen',...Array.from({length:design.rounds},(_,i)=>'round'+i),'paired','leaders','transfer','ablate']){
  const {spec,rows,usage}=load(key)
  const bench=key==='transfer'?unseen:learning
  assert.deepEqual(spec.bench,hashes(bench))
  const slots=schedule(spec)
  for(const {seed,seat} of slots){
   assert.ok(seed>=1793700000&&seed<1793950000)
   if(seat===0){assert.ok(!seen.has(seed));seen.add(seed)}
  }
  if(['leaders','transfer','ablate'].includes(key))assert.deepEqual(spec.players,key==='ablate'?variants():lineup())
  let ticks=0
  assert.deepEqual(Object.keys(spec.players),Object.keys(rows))
  for(const [k,p] of Object.entries(spec.players)){
   assert.ok(!p.build)
   assert.equal(rows[k].length,slots.length)
   rows[k].forEach((r,i)=>{
    ticks+=r[1]
    const q=slots[i]
    if(replay==='full'||(replay==='sample'&&(i===0||i===slots.length-1))){
     let x=null
     const hook=key==='paired'?{observe(s){if(!x&&s.t>=20)x=features(s)}}:{}
     assert.deepEqual(game(q,p,bench[q.enemy],hook),r)
     if(key==='paired')assert.deepEqual(x,xs[i])
     sum.replayed++
    }
   })
  }
  assert.equal(usage.ticks,ticks)
  assert.equal(usage.games,Object.keys(rows).length*slots.length)
  for(const k of ['games','ticks','ms'])sum[k]+=usage[k]
 }
 for(const [key,bench] of [['leaders',learning],['transfer',unseen]]){
  const {spec,rows,usage}=load(key+'Estrel')
  assert.deepEqual(spec,{...load(key).spec,players:{Estrel:{estrel:true}}})
  const slots=schedule(spec)
  assert.equal(usage.games,slots.length)
  assert.equal(usage.ticks,rows.Estrel.reduce((a,r)=>a+r[1],0))
  slots.forEach((q,i)=>{
   if(replay==='full'||(replay==='sample'&&(i===0||i===slots.length-1))){
    assert.deepEqual(game(q,{estrel:true},bench[q.enemy]),rows.Estrel[i])
    sum.replayed++
   }
  })
  for(const k of ['games','ticks','ms'])sum[k]+=usage[k]
 }
 return sum
}
if(import.meta.main)console.log(verify(process.argv[2]??'sample'))
