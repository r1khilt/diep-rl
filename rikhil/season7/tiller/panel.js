import assert from 'node:assert/strict'
import {once} from 'node:events'
import {Worker,parentPort,isMainThread,workerData} from 'node:worker_threads'
import {availableParallelism} from 'node:os'
import {existsSync} from 'node:fs'
import {read,save,file} from '../../season6/common.js'
import {digest} from '../matched.js'
import {estimate} from '../polar/score.js'
import {modes,encode} from '../polar/bench.js'
import {config,training,unseen,conditions,pilot} from './recipe.js'
import {game} from './game.js'
import {actions} from './index.js'

const fixed=constant=>({stride:40,constant})
const control=fixed(0)
export const screen={seed:1615100000,n:1,limit:1150,pilot,bench:training,conditions,
  players:Object.fromEntries(actions.map((name,i)=>[name,fixed(i)]))}
export function design(stage,arms){
  assert.ok(['pilot','scale','repeat'].includes(stage))
  const small=stage==='pilot'
  return {seed:small?1615200000:stage==='scale'?1615300000:1615400000,n:small?4:12,limit:1500,pilot,
    bench:{...training,...unseen},conditions,players:{Pilot:control,...arms}}
}
export function plan(spec){
  const {seed,n,limit,bench,conditions,players}=spec
  assert.ok([seed,n,limit].every(Number.isSafeInteger)&&n>0&&n<=100&&limit>0&&limit<=2000)
  const names=Object.keys(bench)
  assert.equal(new Set(Object.values(bench).map(digest)).size,names.length)
  assert.ok(Object.keys(players).length>1)
  assert.equal(new Set(conditions).size,conditions.length)
  let next=seed
  const jobs=[]
  for(const enemy of names)for(const mode of conditions)for(let i=0;i<n;i++,next++){
    assert.ok(Object.hasOwn(modes,mode))
    for(const seat of [0,1])jobs.push({enemy,seed:next,seat,mode})
  }
  assert.ok(seed>=1615000000&&next<=1619000000)
  return jobs
}
function play(spec,q,id){
  const g=game(spec,q,spec.players[id])
  return [...encode(g),g.visits,g.changes]
}
if(!isMainThread&&workerData?.panel){
  const spec=workerData.panel
  parentPort.on('message',([q,id])=>parentPort.postMessage(play(spec,q,id)))
}
export function verify(spec,p){
  const jobs=plan(spec),ids=Object.keys(spec.players)
  assert.deepEqual(Object.keys(p.records),ids)
  assert.equal(digest(spec),p.hash)
  let ticks=0
  const games={}
  for(const id of ids){
    assert.equal(p.records[id].length,jobs.length)
    games[id]=jobs.map(({enemy,seed,seat,mode},i)=>{
      const row=p.records[id][i]
      const [result,t,timeout,a,b,visits,changes]=row
      assert.ok(row.length===7&&row.every(Number.isFinite))
      assert.ok(Number.isInteger(t)&&t>0&&t<=spec.limit)
      assert.equal(result,Number(a>0)-Number(b>0))
      assert.equal(timeout,+(a>0&&b>0))
      if(timeout)assert.equal(t,spec.limit)
      assert.ok(Number.isSafeInteger(visits)&&visits>=0&&visits<=Math.ceil(t/spec.players[id].stride))
      assert.ok(Number.isSafeInteger(changes)&&changes>=0&&changes<=t)
      if(!visits||id==='Pilot')assert.equal(changes,0)
      if(!changes)assert.deepEqual(row.slice(0,5),p.records.Pilot[i].slice(0,5))
      ticks+=t
      return {result,ticks:t,enemy,seed,seat,condition:mode,tank:spec.bench[enemy].build.tank,visits,changes}
    })
  }
  assert.equal(p.usage.jobs,ids.length*jobs.length)
  assert.equal(p.usage.ticks,ticks)
  return games
}
export function summarize(spec,packet){
  const g=verify(spec,packet),out={}
  const subset=fn=>{
    const prior=g.Pilot.filter(fn)
    return Object.fromEntries(Object.keys(g).map(id=>{
      const rows=g[id].filter(fn)
      // Selection has a single start per opponent and condition. It cannot
      // supply a within-cell uncertainty estimate.
      const score=estimate(rows,null,false,spec.seed,spec.n===1?1:4000)
      const delta=estimate(rows,prior,false,spec.seed,spec.n===1?1:4000)
      if(spec.n===1)for(const q of [score,delta]){delete q.lo;delete q.hi}
      return [id,{score,delta,
        changed:rows.filter(r=>r.changes>0).length,decisions:rows.reduce((s,r)=>s+r.visits,0)}]
    }))
  }
  out.all=subset(()=>true)
  if(Object.keys(spec.bench).some(k=>Object.hasOwn(unseen,k))){
    out.trained=subset(q=>Object.hasOwn(training,q.enemy))
    out.held=subset(q=>Object.hasOwn(unseen,q.enemy))
  }
  const best=(a,b)=>out.all[b].score.mean>out.all[a].score.mean+1e-12?b:a
  out.best=Object.keys(g).reduce(best)
  out.alternative=Object.keys(g).filter(k=>k!=='Pilot').reduce(best)
  return out
}
export async function run(spec,path){
  const jobs=plan(spec),ids=Object.keys(spec.players),total=jobs.length*ids.length
  const workers=Math.min(availableParallelism(),Number(process.env.S4_MAX_WORKERS||1),total)
  assert.ok(Number.isInteger(workers)&&workers>=1)
  const records=Object.fromEntries(ids.map(id=>[id,[]]))
  const pool=Array.from({length:workers},()=>new Worker(new URL(import.meta.url),{workerData:{panel:spec}}))
  const usage={jobs:0,ticks:0},start=performance.now()
  let next=0
  try{
    await Promise.all(pool.map(async w=>{
      while(next<total){
        const i=next++,row=Math.floor(i/ids.length),id=ids[i%ids.length]
        w.postMessage([jobs[row],id])
        const [out]=await once(w,'message')
        records[id][row]=out
        usage.ticks+=out[1]
        usage.jobs++
        if(usage.jobs%128===0||usage.jobs===total){
          console.log(usage.jobs,total,usage.ticks,Math.round(performance.now()-start))
          if(existsSync(file('runs/s7/STOP')))throw Error('Stopped')
        }
      }
    }))
  }finally{await Promise.all(pool.map(w=>w.terminate()))}
  const packet={records,usage,hash:digest(spec)}
  verify(spec,packet)
  if(path)save(path,packet)
  return packet
}
export function models(stage){
  const get=name=>read('runs/s7/tiller-'+name+'.json')
  const top=summarize(screen,get('screen')).alternative
  const fixedWinner={[top]:screen.players[top]}
  const baseline=get(stage+'-ppo'),grouped=get(stage+'-rloo')
  for(const [name,q] of [['ppo',baseline],['rloo',grouped]]){
    assert.equal(q.identity.algorithm,name)
    assert.equal(q.done,true)
    assert.equal(q.history.length,config(stage).updates)
    assert.equal(q.identity.variant,'both')
  }
  assert.deepEqual(grouped.history.map(q=>q.schedule),baseline.history.map(q=>q.schedule))
  assert.deepEqual(grouped.history[0].usage,baseline.history[0].usage)
  return {...fixedWinner,PPO:baseline.policy,Group:grouped.policy}
}
if(import.meta.main&&isMainThread){
  const [key,cmd]=process.argv.slice(2)
  const spec=key==='screen'?screen:design(key,models(key))
  const path='runs/s7/tiller-'+key
  const file=path+(key==='screen'?'':'-panel')+'.json'
  const packet=cmd==='run'?await run(spec,file):read(file)
  const out=summarize(spec,packet)
  save(path+'-report.json',out)
  for(const [k,r] of Object.entries(out.all))console.log(k,r.score,r.delta,'held',out.held?.[k].delta)
  console.log('highest',out.best)
}
