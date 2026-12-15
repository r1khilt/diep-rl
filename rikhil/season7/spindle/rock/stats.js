import {rng} from '../../../sim/engine.js'
import assert from 'node:assert/strict'
const pct=n=>Math.round(1e5*n)/1e5
const sum=a=>a.reduce((s,x)=>s+x,0)
const score=(rows,k)=>pct(sum(rows.map(r=>(1+r[1][k][0])/2))/rows.length)
// Keep each seed's two seats together. Vary only the starting layouts
// within an opponent and delivery setting, preserving the balanced mix.
export function paired(rows,ref=0,k=1){
  const groups=new Map(),signs=[0,0,0]
  for(let i=0;i<rows.length;i+=2){
    const [a]=rows[i],[b]=rows[i+1]
    assert.equal(a.seat,0)
    assert.deepEqual({...a,seat:1},b)
    const id=a.enemy+'-'+a.mode
    if(!groups.has(id))groups.set(id,[])
    let change=0
    for(const [,g] of [rows[i],rows[i+1]]){
      const delta=(g[k][0]-g[ref][0])/2
      change+=delta
      signs[1-Math.sign(delta)]++
    }
    groups.get(id).push(change)
  }
  const random=rng(2134900000)
  const draws=groups.size===rows.length/2?null:Array.from({length:4000},()=>{
    let change=0
    for(const set of groups.values())for(let i=0;i<set.length;i++)change+=set[Math.floor(random()*set.length)]
    return change/rows.length
  }).sort((a,b)=>a-b)
  const wdl=j=>[1,0,-1].map(q=>rows.filter(r=>r[1][j][0]===q).length)
  const fastWins=j=>rows.filter(r=>r[1][j][0]===1&&r[1][j][1]<=350).length
  const losses=j=>rows.filter(r=>r[1][j][0]===-1&&r[1][j][1]<=350).length
  return {n:rows.length,ref,k,score:[score(rows,ref),score(rows,k)],wdl:[wdl(ref),wdl(k)],signs,
    early:[losses(ref),losses(k)],fastWins:[fastWins(ref),fastWins(k)],active:rows.filter(r=>r[1][k][2]>0).length,
    delta:pct(sum([...groups.values()].flat())/rows.length),interval:draws&&[pct(draws[100]),pct(draws[3899])]}
}
