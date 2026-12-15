import assert from 'node:assert/strict'
import {rng} from '../../sim/engine.js'
import {read,save} from '../../season6/common.js'
import {actors,schedule} from './evaluate.js'
import {scaled} from './scale.js'
import {digest} from './config.js'

const mean=xs=>xs.reduce((s,x)=>s+x,0)/xs.length
const interval=xs=>{
  xs.sort((a,b)=>a-b)
  return [xs[Math.floor(xs.length*.025)],xs[Math.ceil(xs.length*.975)-1]]
}

// Keep each seat pair together, and apply one sampled panel to every fit.
// Resampling fits as well estimates sensitivity to independent training runs.
export function contrast(panels,tasks,mask,rival,iterations){
  const groups=panels[0].modes.map(m=>tasks.flatMap((s,j)=>s.condition===m&&mask(s)?[j]:[]))
  assert.ok(groups.every(g=>g.length>0))
  const chosen=groups.flat(),n=chosen.length,random=rng(1377960000)
  const delta=panels.map(q=>tasks.map((_,j)=>{
    const a=q.returns.Cascade,b=q.returns[rival],i=2*j
    return (a[i]+a[i+1]-b[i]-b[i+1])/4
  }))
  const byRun=delta.map(d=>mean(chosen.map(j=>d[j])))
  const point=mean(byRun),fixed=[],resampled=[],total=new Float64Array(delta.length)
  for(let b=0;b<iterations;b++){
    total.fill(0)
    for(const g of groups)for(let i=0;i<g.length;i++){
      const idx=g[Math.floor(random()*g.length)]
      for(let r=0;r<delta.length;r++)total[r]+=delta[r][idx]
    }
    let x=0,y=0
    for(let r=0;r<delta.length;r++){
      x+=total[r]
      y+=total[Math.floor(random()*delta.length)]
    }
    fixed.push(x/(n*delta.length))
    resampled.push(y/(n*delta.length))
  }
  return {starts:n,byRun,point,runSD:Math.sqrt(byRun.reduce((s,x)=>s+(x-point)**2,0)/(byRun.length-1)),
    fixedRuns:interval(fixed),resampledRuns:interval(resampled)}
}

export function aggregate(reports,iterations=4000){
  assert.ok(reports.length>=2&&Number.isSafeInteger(iterations)&&iterations>=100)
  const first=reports[0],panels=reports.map(r=>r.confirmation),panel=panels[0],tasks=schedule(panel)
  const seen=new Set(),training=[]
  for(const {training:t,confirmation:q} of reports){
    const {scale,starts,hash,jobs}=t.usage
    assert.ok(scale&&!seen.has(scale.run),'Training run missing or repeated')
    seen.add(scale.run)
    const c=scaled(scale.run,scale.scheduled)
    assert.deepEqual(c.scale,scale)
    assert.equal(hash,digest(c))
    assert.equal(starts,scale.scheduled,'Complete the planned shards before pooling')
    assert.equal(jobs,starts*6)
    assert.deepEqual([t.batch,t.members,t.epochs,starts],
      [first.training.batch,first.training.members,first.training.epochs,first.training.usage.starts])
    assert.deepEqual(schedule(q),tasks)
    assert.equal(q.limit,panel.limit)
    assert.equal(q.usage.jobs,12*tasks.length)
    assert.deepEqual([q.train,q.held,q.modes],[panel.train,panel.held,panel.modes])
    for(const k of actors){
      const a=q.returns[k]
      assert.ok(a.length===tasks.length*2&&a.every(x=>[-1,0,1].includes(x)))
      assert.equal(mean(a.map(x=>(x+1)/2)),q.stats[k].all.points)
      if(k!=='Cascade'&&k!=='Reward')assert.deepEqual(a,panel.returns[k])
    }
    training.push(scale)
  }
  const masks={all:()=>true,core:s=>panel.train.includes(s.enemy),held:s=>panel.held.includes(s.enemy)}
  const contrasts=Object.fromEntries(Object.entries(masks).map(([k,m])=>[k,
    Object.fromEntries(actors.slice(0,-1).map(rival=>[rival,contrast(panels,tasks,m,rival,iterations)]))]))
  return {seed:panel.seed,n:panel.n,training,iterations,models:reports.map(q=>q.modelHash),
    points:Object.fromEntries(actors.map(k=>[k,mean(panels.map(p=>p.stats[k].all.points))])),contrasts}
}
if(import.meta.main){
  const [name,...paths]=process.argv.slice(2)
  assert.match(name,/^cascade-[a-z0-9-]+$/)
  const result=aggregate(paths.map(read))
  save('runs/s7/'+name+'.json',result)
  console.log(result.points,result.contrasts.all)
}
