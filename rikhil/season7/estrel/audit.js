import {load,hashes,game,schedule,train} from './games.js'
import {unseen} from './panel.js'
import {shortlist,choose} from './qualify.js'
import {design,evolve} from './evolve.js'
import {build} from '../builds.js'
import {school} from './index.js'
import assert from 'node:assert/strict'
export function selection(){
 const q=load('qualify')
 assert.deepEqual(JSON.parse(JSON.stringify(evolve(true))),load('evolution'))
 assert.deepEqual(JSON.parse(JSON.stringify(shortlist())),q.spec.players)
 assert.deepEqual(choose(q),load('local'))
}
export function verify(replay='none'){
 selection()
 const seen=new Set(),sum={games:0,ticks:0,ms:0,replayed:0}
 for(const key of ['train','screen','routes',...Array.from({length:design.rounds},(_,i)=>'round'+i),'qualify','leaders','transfer','ablate']){
  const {spec,rows,usage}=load(key)
  const bench=key==='transfer'?unseen:train
  assert.deepEqual(spec.bench,hashes(bench))
  const slots=schedule(spec)
  for(const {seed,seat} of slots){
   assert.ok(seed>=1793100000&&seed<1794000000)
   if(seat===0){assert.ok(!seen.has(seed));seen.add(seed)}
  }
  if(['leaders','transfer','ablate'].includes(key))assert.deepEqual(spec.players.Estrel,load('local'))
  let ticks=0
  assert.deepEqual(Object.keys(spec.players),Object.keys(rows))
  for(const [k,p] of Object.entries(spec.players)){
   const b=p.build??school.build
   assert.deepEqual(b,build(52,b.stats))
   assert.equal(rows[k].length,slots.length)
   rows[k].forEach((r,i)=>{
    ticks+=r[1]
    const q=slots[i]
    if(replay==='full'||(replay==='sample'&&(i===0||i===slots.length-1))){
     assert.deepEqual(game(q,p,bench[q.enemy]),r)
     sum.replayed++
    }
   })
  }
  assert.equal(usage.ticks,ticks)
  assert.equal(usage.games,Object.keys(rows).length*slots.length)
  for(const k of ['games','ticks','ms'])sum[k]+=usage[k]
 }
 return sum
}
if(import.meta.main)console.log(verify(process.argv[2]??'sample'))
