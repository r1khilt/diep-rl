// New randomized games under unmodified Intercept. Evaluate the same
// matured label using the assigned, reversed and zero requested shift.
// This is a forecast test, not a counterfactual replay of the simulation.
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {rng} from '../../sim/engine.js'
import {file,read,save} from '../../season6/common.js'
import {withPool} from '../../season4/pool.js'
import {job} from '../league.js'
import {compile as frozen,clip,mid} from '../intercept/network.js'
import {compile,treatment} from './network.js'
import {perturb} from './index.js'
import {recipe} from './config.js'
import {signature} from './shard.js'

const seed=1273000000,randomSeed=1274000000
export function auditSchedule(c,repeats=6){
  assert.ok(Number.isSafeInteger(repeats)&&repeats>=2&&repeats<=512&&c.wave===1)
  return Array.from({length:32*repeats},(_,i)=>{
    const j=i>>1,enemy=Object.keys(c.train)[j%4],condition=c.modes[(j>>2)%4]
    const actor={...c.pilot,orbitals:{record:true,explore:randomSeed+i}}
    return job(actor,c.train[enemy],seed+j,i%2,condition,c.limit)
  })
}

const mean=(p,scale)=>p.reduce((s,v,i)=>s+v*(i-mid)*scale,0)
export function compare(row,forecast){
  const {x:{action,intended,delta},offset,scale,base}=row
  assert.equal(intended,0)
  assert.ok([-64,-32,32,64].includes(delta))
  const effect=d=>treatment(row,perturb(row,base,d))
  assert.equal(effect(delta),action)
  const target=mid+clip(Math.round(offset/scale),mid)
  const actual=forecast(action),reversed=forecast(effect(-delta)),blind=forecast(0)
  const loss=p=>-Math.log(Math.max(1e-12,p[target]))
  return {assigned:loss(actual),reversed:loss(reversed),blind:loss(blind),
    gainOverBlind:loss(blind)-loss(actual),gainOverReversed:loss(reversed)-loss(actual),
    signedResidual:Math.sign(delta)*((target-mid)*scale-mean(blind,scale)),
    expectedResponse:Math.sign(delta)*(mean(actual,scale)-mean(reversed,scale))/2}
}

export function blockSummary(blocks,repeats,iterations=4000){
  assert.ok(blocks.length===16*repeats)
  const keys=Object.keys(blocks.find(b=>b.n>0).sum)
  const aggregate=sample=>{
    const sums=Object.fromEntries(keys.map(k=>[k,0]))
    let n=0
    for(const i of sample){
      const b=blocks[i]
      for(const k of keys)sums[k]+=b.sum[k]??0
      n+=b.n
    }
    assert.ok(n>0)
    return Object.fromEntries(keys.map(k=>[k,sums[k]/n]))
  }
  const point=aggregate(blocks.keys()),random=rng(seed+900000)
  const bootstrap=Array.from({length:iterations},()=>aggregate(blocks.map((b,i)=>
    i%16+16*Math.floor(random()*repeats))))
  return Object.fromEntries(keys.map(k=>{
    const v=bootstrap.map(b=>b[k]).sort((a,b)=>a-b)
    return [k,{mean:point[k],lo:v[Math.floor(iterations*.025)],hi:v[Math.ceil(iterations*.975)-1]}]
  }))
}

export async function audit(c,model,repeats=6){
  const jobs=auditSchedule(c,repeats),blocks=[]
  const net=compile(model.orbitals.model),prior=frozen(c.pilot.intercept.net)
  assert.deepEqual(model.intercept,c.pilot.intercept)
  const usage=await withPool(async(play,usage)=>{
    const batch=4*usage.workers
    for(let j=0;j<jobs.length;j+=batch){
      if(existsSync(file('runs/s7/STOP')))throw Error('Stopped')
      const games=await play(jobs.slice(j,j+batch))
      for(const [i,g] of games.entries()){
        const t=jobs[j+i]
        assert.deepEqual([g.seed,g.seat,g.condition],[t.seed,t.seat,t.condition])
        if(!g.seat)blocks.push({seed:g.seed,condition:g.condition,n:0,ticks:0,active:0,randomized:0,labels:0,sum:{}})
        const b=blocks.at(-1)
        b.ticks+=g.ticks
        b.active+=g.sample.active
        b.randomized+=g.sample.randomized
        b.labels+=g.sample.rows.length
        for(const row of g.sample.rows){
          if(!row.x.delta)continue
          const x=row.x.x
          const metrics=compare(row,net(x,prior(x.slice(0,36))))
          b.n++
          for(const [k,v] of Object.entries(metrics))b.sum[k]=(b.sum[k]??0)+v
        }
      }
      console.log('audit',usage.jobs,usage.ticks)
    }
  },3)
  const total=key=>blocks.reduce((s,b)=>s+b[key],0)
  assert.equal(total('ticks'),usage.ticks)
  return {seed,randomSeed,repeats,usage,hash:signature({c,model}),perturbed:total('n'),randomized:total('randomized'),
    labels:total('labels'),active:total('active'),metrics:blockSummary(blocks,repeats),blocks}
}

if(import.meta.main){
  const dir='season7/orbitals/work/'
  const result=await audit(recipe('pilot'),read(dir+'fit2.json').model)
  save(dir+'audit.json',result)
  console.log(result.metrics)
}
