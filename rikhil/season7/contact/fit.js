import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {rng} from '../../sim/engine.js'
import {width,names,scores,select} from './index.js'
import {schedule,signature} from './shard.js'

const vec=()=>new Float64Array(width)
const matrix=()=>Array.from({length:width},vec)
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0)
const outer=(a,x)=>{for(let i=0;i<width;i++)for(let j=0;j<width;j++)a[i][j]+=x[i]*x[j]}
const mean=a=>a.reduce((s,x)=>s+x,0)/Math.max(1,a.length)
export const reward=r=>(r.trial-r.base)/2
export const options={penalty:14,risk:.65,margin:.01}

// Solve the ridge normal equations and reuse the Cholesky factor for each
// cluster's residual score. No explicit matrix inverse is necessary.
export function factor(a){
  const l=matrix()
  for(let i=0;i<width;i++)for(let j=0;j<=i;j++){
    let v=a[i][j]
    for(let k=0;k<j;k++)v-=l[i][k]*l[j][k]
    if(i===j){
      assert.ok(v>0&&Number.isFinite(v))
      l[i][j]=Math.sqrt(v)
    }else l[i][j]=v/l[j][j]
  }
  return b=>{
    const x=vec()
    for(let i=0;i<width;i++){
      let v=b[i]
      for(let k=0;k<i;k++)v-=l[i][k]*x[k]
      x[i]=v/l[i][i]
    }
    for(let i=width-1;i>=0;i--){
      let v=x[i]
      for(let k=i+1;k<width;k++)v-=l[k][i]*x[k]
      x[i]=v/l[i][i]
    }
    return x
  }
}

export function ridge(rows,penalty){
  const a=matrix(),b=vec()
  for(let i=0;i<width;i++)a[i][i]=penalty*(i?1:.35)
  for(const r of rows){
    outer(a,r.x)
    const y=reward(r)
    for(let j=0;j<width;j++)b[j]+=r.x[j]*y
  }
  const solve=factor(a),w=solve(b),blocks=new Map(),se=matrix()
  for(const r of rows){
    const err=reward(r)-dot(r.x,w)
    if(!blocks.has(r.seed))blocks.set(r.seed,vec())
    const score=blocks.get(r.seed)
    for(let j=0;j<width;j++)score[j]+=r.x[j]*err
  }
  for(const x of blocks.values())outer(se,solve(x))
  // A weak residual floor prevents unobserved directions appearing certain.
  for(let i=0;i<width;i++){
    const pseudo=vec()
    pseudo[i]=Math.sqrt(.08*penalty*(i?1:.35))
    outer(se,solve(pseudo))
  }
  return {w:Array.from(w),se:se.flatMap(v=>Array.from(v))}
}

export function audit(c,shards){
  const rows=[],bySeed=new Set(),hash=signature(c)
  const usage={jobs:0,ticks:0,workerMs:0}
  for(const part of shards){
    assert.equal(part.hash,hash)
    assert.equal(part.done,true)
    const tasks=schedule(c,part.start,part.n)
    assert.equal(part.rows.length*2,tasks.length)
    assert.equal(part.usage.jobs,tasks.length)
    let ticks=0
    for(const [i,r] of part.rows.entries()){
      const j=tasks[i*2+1]
      const enemy=Object.keys(c.train)[(r.seed-c.seed)%4]
      assert.deepEqual([r.enemy,r.seat,r.seed,r.mode,r.code],[enemy,j.seat,j.seed,j.condition,j.policies[0].contact.code])
      assert.ok(!c.held[r.enemy]&&Object.hasOwn(c.train,r.enemy))
      assert.ok([-1,0,1].includes(r.base)&&[-1,0,1].includes(r.trial))
      assert.ok(r.changed||r.base===r.trial)
      if(!r.seat){
        assert.ok(!bySeed.has(r.seed),'Overlapping shard')
        bySeed.add(r.seed)
      }
      if(r.x)assert.ok(r.x.length===width&&r.x.every(v=>Number.isFinite(v)&&Math.abs(v)<=2)&&r.t>=c.start)
      else assert.ok(!r.changed&&r.t===null)
      rows.push(r)
      ticks+=r.ticks
    }
    assert.equal(ticks,part.usage.ticks)
    usage.jobs+=part.usage.jobs;usage.ticks+=ticks
    usage.workerMs+=part.usage.ms*part.usage.workers
  }
  rows.sort((a,b)=>a.seed-b.seed||a.seat-b.seat)
  for(const [i,r] of rows.entries())assert.equal(r.seed,c.seed+(i>>1),'Incomplete training prefix')
  return {rows,hash,usage}
}

// Doubly robust estimate on untouched start blocks. Only the logged arm has
// an observed delta. The baseline always has exactly zero incremental value.
export function estimate(rows,model,seed,constant){
  const direct={...model,risk:0},counts=names.map(()=>0),blocks=[]
  let matched=0,changed=0
  const armCount=names.length-1
  for(let i=0;i<rows.length;i+=2){
    const block=[0,0,0]
    for(const r of rows.slice(i,i+2)){
      assert.equal(r.seed,rows[i].seed)
      const k=r.x?(constant??select(model,r.x)):0
      counts[k]++
      if(!k)continue
      const predicted=scores(direct,r.x)[k],p=r.code===k?armCount:0
      const y=reward(r)
      block[0]+=(predicted+p*(y-predicted))/2
      block[1]+=p*y/2
      block[2]+=predicted/2
      if(p){matched++;changed+= +(y!==0)}
    }
    blocks.push(block)
  }
  const random=rng(seed),boot=[]
  for(let i=0;i<4000;i++){
    let t=0
    for(let j=0;j<blocks.length;j++)t+=blocks[Math.floor(random()*blocks.length)][0]
    boot.push(t/blocks.length)
  }
  boot.sort((a,b)=>a-b)
  const [dr,ips,directMean]=[0,1,2].map(k=>mean(blocks.map(row=>row[k])))
  return {starts:blocks.length,counts,matched,changed,dr,ips,directMean,lo:boot[100],hi:boot[3899]}
}

export function fit(c,shards){
  const {rows,hash,usage}=audit(c,shards)
  assert.ok(rows.length>=160,'Need at least 80 starts')
  const val=r=>Math.floor((r.seed-c.seed)/16)%5===4
  const held=rows.filter(val),train=rows.filter(q=>!val(q)&&q.x)
  const {risk,margin,penalty}=options
  const arms=[],byArm=[]
  for(let code=1;code<names.length;code++){
    const subset=train.filter(r=>r.code===code)
    assert.ok(subset.length>0)
    arms.push(ridge(subset,penalty))
    byArm.push({code,n:subset.length,changed:subset.filter(q=>q.changed).length,
      better:subset.filter(q=>reward(q)>0).length,worse:subset.filter(q=>reward(q)<0).length,
      mean:mean(subset.map(reward))})
  }
  const fixed=byArm.reduce((a,b)=>b.mean>a.mean?b:a).code
  const model={risk,margin,arms}
  const validation={critic:estimate(held,model,c.seed),fixed:estimate(held,model,c.seed,fixed)}
  return {usage,hash,byArm,fixed,validation,options,eligible:rows.filter(g=>g.x).length,
    model:{...c.pilot,contact:{start:c.start,model}}}
}
if(import.meta.main){
  const [name,input,...paths]=process.argv.slice(2)
  assert.match(name,/^contact-[a-z0-9-]+$/)
  const result=fit(read(input),paths.map(read))
  console.log(result.byArm,result.validation)
  save('runs/s7/'+name+'.json',result)
}
