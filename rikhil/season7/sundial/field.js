// Join three non-overlapping groups of settings. The display order and the
// resampling order must agree, including when a group has four settings.
import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {rng} from '../../sim/engine.js'
import {check,modes} from '../polar/bench.js'
import {table} from '../polar/paired.js'
import {digest} from '../matched.js'
import {panels} from './rapid.js'
import {identity} from './challenger.js'

export const parts=['regular','uneven','two']
export function combine(load=k=>read('season7/sundial/'+k+'.json')){
  const {n,limit,bench,players,seed}=panels.regular
  assert.equal(Object.keys(bench).length,48)
  assert.equal(new Set(Object.values(bench).map(w=>w.build.tank)).size,48)
  assert.deepEqual(Object.keys(players),['Haven2','Rapid5','Rapid7'])
  assert.equal(digest(players.Rapid5),identity)
  assert.deepEqual(players.Haven2,read('models/haven2.json'))
  assert.deepEqual(players.Rapid5,read('models/rapid5.json'))
  const conditions=[],blocks=[],seen=new Set()
  const games=Object.fromEntries(Object.keys(players).map(k=>[k,[]]))
  const usage={jobs:0,ticks:0}
  for(const k of parts){
    const c=panels[k],q=load(k)
    const {conditions:group,seed:first,...other}=c
    assert.deepEqual(other,{n,limit,bench,players})
    const packet=check(c,q)
    for(const r of packet.Haven2)if(r.seat===0){
      assert.ok(!seen.has(r.seed))
      seen.add(r.seed)
    }
    blocks.push({first,group})
    conditions.push(...group)
    for(const id in games)games[id].push(...packet[id])
    usage.jobs+=q.usage.jobs
    usage.ticks+=q.usage.ticks
  }
  assert.equal(conditions.length,14)
  assert.deepEqual(new Set(conditions),new Set(Object.keys(modes)))
  assert.equal(seen.size,n*48*14)
  assert.equal(usage.jobs,seen.size*6)
  return {spec:{n,limit,bench,players,seed,conditions,blocks},games,usage}
}
export function report({spec,games},candidate,base='Haven2'){
  assert.ok(Object.hasOwn(games,candidate)&&Object.hasOwn(games,base)&&base!==candidate)
  function cell(keep){
    return table(games[candidate].filter(keep),games[base].filter(keep),spec.seed)
  }
  function by(key){
    return Object.fromEntries([...new Set(games[base].map(g=>g[key]))].map(k=>[k,cell(g=>g[key]===k)]))
  }
  return {whole:cell(()=>true),groups:Object.fromEntries(parts.map(k=>[k,
    cell(g=>panels[k].conditions.includes(g.condition))])),conditions:by('condition'),opponents:by('enemy')}
}
// Sensitivity to the mix of rival classes. Each row is a whole opponent,
// including both seats, all settings and all starts. This resampling is
// separate from the uncertainty about layouts for a fixed roster.
export function composition(opponents,seed){
  const entries=Object.values(opponents)
  assert.equal(entries.length,48)
  assert.ok(entries.every(v=>v.starts===entries[0].starts&&Number.isFinite(v.delta.mean)))
  const gains=entries.map(x=>x.delta.mean)
  const total=gains.reduce((s,g)=>s+g,0)
  const random=rng(seed),draws=new Float64Array(10000)
  for(let i=0;i<draws.length;i++){
    let sum=0
    for(let j=0;j<gains.length;j++)sum+=gains[Math.floor(random()*gains.length)]
    draws[i]=sum/gains.length
  }
  draws.sort()
  return {better:gains.filter(v=>v>0).length,worse:gains.filter(v=>v<0).length,
    minOmitOne:(total-Math.max(...gains))/(gains.length-1),
    maxOmitOne:(total-Math.min(...gains))/(gains.length-1),
    lo:draws[249],hi:draws[9749]}
}
if(import.meta.main){
  const data=combine()
  console.log(data.usage)
  for(const [candidate,reference] of [['Rapid5','Haven2'],['Rapid7','Haven2'],['Rapid5','Rapid7']]){
    const {whole,groups,opponents,conditions}=report(data,candidate,reference)
    const line=(k,{after:a,base:b,delta:d})=>console.log(k,[a.w,a.l,a.d].join('/'),[b.w,b.l,b.d].join('/'),
      ...[a.mean,b.mean,d.mean,d.lo,d.hi].map(x=>(100*x).toFixed(3)))
    line(candidate+' vs '+reference,whole)
    console.log('transitions',whole.grid)
    console.log('Roster sensitivity',composition(opponents,data.spec.seed))
    for(const [k,q] of Object.entries(groups))line(k,q)
    if(process.argv[2]==='full')for(const [k,q] of Object.entries(conditions))line(k,q)
    const ordered=Object.entries(opponents).sort((a,b)=>a[1].delta.mean-b[1].delta.mean)
    for(const [k,q] of [...ordered.slice(0,5),...ordered.slice(-5)])line(k,q)
  }
}
