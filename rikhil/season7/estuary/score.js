import assert from 'node:assert/strict'
import {rng} from '../../sim/engine.js'
import {dot} from '../exploiters/equilibrium.js'
import {schedule} from './run.js'
const mean=xs=>xs.reduce((a,b)=>a+b,0)/xs.length
const pure=(rows,id)=>rows.map(key=>Number(key===id))
function compare(rows,base,groups,seed,reps){
 const values=rows.map((s,i)=>s-base[i])
 const rand=rng(seed),draws=[]
 for(let i=0;i<reps;i++){
  let sum=0
  for(const indices of groups)for(let j=0;j<indices.length;j++){
   const n=indices[Math.floor(rand()*indices.length)]
   sum+=values[n]+values[n+1]
  }
  draws.push(sum/values.length)
 }
 draws.sort((a,b)=>a-b)
 return {mean:mean(values),lo:draws[Math.floor(.025*reps)],hi:draws[Math.floor(.975*reps)]}
}
// Evaluate the exact expectation over independent pre-game deployment
// draws. The paired bootstrap resamples starts, not individual seats.
export function score(packet,policy,seed,reps=4000){
 const {config,records}=packet
 assert.deepEqual(policy.hashes,config.players)
 assert.ok(!config.symmetric)
 const slots=schedule(config)
 const paired=new Map()
 for(let i=0;i<slots.length;i+=2){
  const q=slots[i],k=q.condition+'/'+q.enemy
  assert.deepEqual({...q,seat:1},slots[i+1])
  if(!paired.has(k))paired.set(k,[])
  paired.get(k).push(i)
 }
 const groups=[...paired.values()]
 const rules={...Object.fromEntries(policy.rows.map(id=>[id,pure(policy.rows,id)])),...policy.rules}
 const arms={},raw={}
 for(const [id,weights] of Object.entries(rules)){
  assert.ok(weights.every(w=>w>=0)&&Math.abs(weights.reduce((a,b)=>a+b,0)-1)<1e-7)
  const scores=raw[id]=records.map(row=>dot(weights,row.map(g=>(g[0]+1)/2)))
  const group=(key)=>Object.fromEntries([...new Set(slots.map(q=>q[key]))].map(k=>[k,mean(scores.filter((_,i)=>slots[i][key]===k))]))
  const opponents=group('enemy'),modes=group('condition')
  const count=v=>records.reduce((sum,row)=>sum+dot(weights,row.map(g=>+(g[0]===v))),0)
  arms[id]={mean:mean(scores),first:mean(scores.filter((_,i)=>i%2===0)),second:mean(scores.filter((_,i)=>i%2===1)),
    worst:Math.min(...Object.values(opponents)),expected:[count(1),count(0),count(-1)],opponents,modes}
 }
 const contrasts={}
 const controls=new Set(['Haven2','Rapid5','Sundial','School',policy.single,'Uniform'])
 for(const key of new Set(['Robust','Maximin',policy.single,...policy.newBuilds])){
  contrasts[key]={}
  for(const base of controls)if(base!==key)contrasts[key][base]=compare(raw[key],raw[base],groups,seed,reps)
 }
 return {starts:slots.length/2,arms,contrasts}
}
