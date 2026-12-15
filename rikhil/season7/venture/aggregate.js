// Repeated training on disjoint starts with a common confirmation panel.
// Sample a start once per draw, then apply it to every selected policy.
// Never count repeated deterministic controls as independent evidence.
import assert from 'node:assert/strict'
import {rng} from '../../sim/engine.js'
import {read,save} from '../../season6/common.js'
import {actors,family,schedule} from './evaluate.js'

const mean=xs=>xs.reduce((a,b)=>a+b,0)/xs.length
const interval=xs=>{
  xs.sort((a,b)=>a-b)
  return [xs[Math.floor(xs.length*.025)],xs[Math.ceil(xs.length*.975)-1]]
}
const diff=(q,ref,j)=>{
  const {Venture:v,[ref]:r}=q.returns
  return (v[2*j]+v[2*j+1]-r[2*j]-r[2*j+1])/4
}
function compare(reports,starts,mask,ref,iterations){
  const runs=reports.map(q=>q.confirmation),random=rng(runs[0].seed+1000)
  const groups=runs[0].modes.map(m=>starts.flatMap((s,j)=>s.condition===m&&mask(s)?[j]:[]))
  const n=groups.flat().length
  assert.ok(groups.every(g=>g.length>0))
  const matrix=runs.map(q=>starts.map((_,j)=>diff(q,ref,j)))
  const byRun=matrix.map(row=>mean(groups.flat().map(j=>row[j])))
  const point=mean(byRun)
  const fixed=[],resampled=[]
  const totals=new Float64Array(runs.length)
  for(let k=0;k<iterations;k++){
    totals.fill(0)
    for(const g of groups)for(let i=0;i<g.length;i++){
      const j=g[Math.floor(random()*g.length)]
      for(let r=0;r<runs.length;r++)totals[r]+=matrix[r][j]
    }
    let x=0,y=0
    for(let r=0;r<runs.length;r++){
      x+=totals[r]
      y+=totals[Math.floor(random()*runs.length)]
    }
    fixed.push(x/(n*runs.length))
    resampled.push(y/(n*runs.length))
  }
  return {starts:n,byRun,point,runSD:Math.sqrt(byRun.reduce((s,v)=>s+(v-point)**2,0)/(byRun.length-1)),
    fixedRuns:interval(fixed),resampledRuns:interval(resampled)}
}

export function aggregate(reports,iterations=4000){
  assert.ok(reports.length>=2&&Number.isSafeInteger(iterations)&&iterations>=100)
  const first=reports[0],panel=first.confirmation,starts=schedule(panel)
  const spans=[]
  for(const {training:t,confirmation:q} of reports){
    assert.deepEqual(schedule(q),starts)
    assert.equal(q.limit,panel.limit)
    assert.deepEqual([q.train,q.held,q.modes],[panel.train,panel.held,panel.modes])
    assert.deepEqual([t.rounds,t.starts,t.limit],[first.training.rounds,first.training.starts,first.training.limit])
    const length=t.starts*t.rounds
    assert.ok(t.usage.jobs===6*length&&q.usage.jobs===10*starts.length)
    for(const s of spans)for(const [key,len] of [['seed',length],['noise',4*length]])
      assert.ok(Math.abs(t[key]-s[key])>=len,'Training runs overlap')
    spans.push({seed:t.seed,noise:t.noise})
    for(const k of actors){
      const a=q.returns[k]
      assert.ok(a.length===2*starts.length&&a.every(x=>[-1,0,1].includes(x)))
      assert.equal(mean(a.map(x=>(1+x)/2)),q.stats[k].all.points)
      if(['Intercept','Press','Sweep'].includes(k))assert.deepEqual(a,panel.returns[k])
    }
  }
  const masks={all:()=>true,family:s=>family.includes(s.enemy),held:s=>panel.held.includes(s.enemy)}
  const panels=Object.fromEntries(Object.entries(masks).map(([name,mask])=>[name,
    Object.fromEntries(actors.slice(0,-1).map(k=>[k,compare(reports,starts,mask,k,iterations)]))]))
  return {training:spans,models:reports.map(q=>q.modelHash),iterations,seed:panel.seed,n:panel.n,panels}
}
if(import.meta.main){
  const [name,...paths]=process.argv.slice(2)
  assert.match(name,/^venture-[a-z0-9-]+$/)
  const result=aggregate(paths.map(read))
  save('runs/s7/'+name+'.json',result)
  console.log('Venture minus Intercept',result.panels.all.Intercept)
}
