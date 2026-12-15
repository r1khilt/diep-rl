// Resample whole opponents, keeping both seats, all starts and all delivery
// profiles for a given opponent together. This complements the dashboard's
// conditional resampling of starts within a fixed roster.
import assert from 'node:assert/strict'
import {rng} from '../../sim/engine.js'
import {read,save} from '../../season6/common.js'
import {check} from '../polar/bench.js'
import {measure,streams} from '../polar/cost.js'
import {conversion} from '../polar/paired.js'
import {field} from '../strand/study.js'
import {actors} from '../auriga/recipe.js'
import {panels,Lumen,Straight} from './recipe.js'

function tally(rows){
  const n=rows.length
  assert.ok(n>0)
  const w=rows.filter(g=>g.result===1).length,l=rows.filter(g=>g.result===-1).length,d=n-w-l
  return {n,w,l,d,score:(w+.5*d)/n}
}
export function cluster(a,b,seed,reps=10000){
  const same=conversion(a,b)
  assert.ok(Number.isSafeInteger(reps)&&reps>0)
  function paired(f){
    const after=tally(a.filter(f)),base=tally(b.filter(f))
    return {after,base,delta:after.score-base.score}
  }
  const group=axis=>Object.fromEntries([...new Set(a.map(r=>r[axis]))].map(k=>[k,paired(g=>g[axis]===k)]))
  const whole=paired(()=>true),opponents=group('enemy')
  const values=Object.values(opponents).map(g=>{
    assert.equal(g.after.n*Object.keys(opponents).length,whole.after.n)
    return g.delta
  })
  const n=values.length,random=rng(seed),boot=new Float64Array(reps)
  for(let j=0;j<reps;j++){
    let sum=0
    for(let i=0;i<n;i++)sum+=values[Math.floor(random()*n)]
    boot[j]=sum/n
  }
  boot.sort()
  return {whole,opponents,modes:group('condition'),seats:group('seat'),same,
    interval:{unit:'enemy',n,reps,seed,lo:boot[Math.floor(.025*reps)],hi:boot[Math.ceil(.975*reps)-1]}}
}
export function audit(k,after='Lumen',base='Auriga'){
  const spec=panels[k],q=read('season7/lumen/'+k+'.json'),games=check(spec,q)
  assert.ok(games[after]&&games[base]&&after!==base)
  return {hash:q.hash,after,base,...cluster(games[after],games[base],spec.seed)}
}
if(import.meta.main){
  const [op,...keys]=process.argv.slice(2)
  if(op==='cost'){
    const data=streams(['Hunter','SpreadShot','GunnerTrapper','Rocketeer','Factory','Overlord'],
      1799400000,field,actors.Vortex,['clean','jitter','lag5','longView','sampled'])
    const q=measure(data,{Vortex:actors.Vortex,Auriga:actors.Auriga,Straight,Lumen},7)
    save('season7/lumen/cost.json',q)
    console.log(q.frames,Object.entries(q.results).map(([k,v])=>[k,v.medianCPU,v.p95]))
  }else{
    assert.equal(op,'report')
    for(const k of keys){
      const {whole,interval,modes,seats,opponents}=audit(k)
      const ds=Object.values(opponents).map(q=>Math.sign(q.delta))
      console.log(k,whole,interval,'better/same/worse',[1,0,-1].map(x=>ds.filter(v=>v===x).length))
      for(const [name,r] of Object.entries({...modes,...seats}))
        console.log(name,r.after.n,...[r.after.score,r.base.score,r.delta].map(x=>(x*100).toFixed(2)))
    }
  }
}
