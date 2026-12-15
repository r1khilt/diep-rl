// A paired, cross-play search for the Breakwater and Swell mirror policies.
// The training harness chooses a rival and layout. Only the delivered
// camera frames and public arena size reach either controller.
import assert from 'node:assert/strict'
import {Worker,workerData,isMainThread,parentPort} from 'node:worker_threads'
import {availableParallelism} from 'node:os'
import {existsSync} from 'node:fs'
import {once} from 'node:events'
import {rng} from '../../sim/engine.js'
import {read,save,file} from '../../season6/common.js'
import {digest} from '../matched.js'
import {modes,match} from '../polar/bench.js'
import {compose,origin,valid,mutate,families,specialist} from './genome.js'

const clip=x=>Math.min(1,Math.max(-1,x))
export function checkConfig(c){
  assert.equal(c.family,'gyre')
  assert.ok(families.includes(c.kind)&&typeof c.dynamic==='boolean')
  const {seed,generations,first,deep,population,keep,limit}=c
  assert.ok([seed,generations,first,deep,population,keep,limit].every(Number.isSafeInteger))
  assert.ok(seed>=1760000000&&seed+generations*(first+deep)<=1767000000)
  assert.ok(generations>=1&&generations<=90&&first>=2&&deep>=first&&deep<=128)
  assert.ok(population>=5&&population<=64&&keep>=3&&keep<population&&limit>=120&&limit<=1500)
  assert.ok(c.conditions.length&&c.conditions.every(k=>Object.hasOwn(modes,k)))
  assert.ok(new Set(c.conditions).size===c.conditions.length)
  const ids=Object.keys(c.bench)
  assert.ok(ids.length>=2&&ids.every(k=>/^[A-Z][A-Za-z0-9]+$/.test(k)))
  assert.ok(ids.includes('Windrose')&&new Set(Object.values(c.bench).map(digest)).size===ids.length)
  assert.ok(Object.values(c.bench).every(p=>p.build.tank===42))
  if(c.loadout!==undefined){
    assert.equal(c.loadout,'Vortex')
    assert.equal(c.kind,'regular')
    assert.ok(c.conditions.every(x=>['center','arena','physics','open','clean'].includes(x)))
    const {Vortex,Rapid5}=c.bench
    assert.deepEqual(Vortex.build,Rapid5.build)
    assert.deepEqual(Vortex.pilot.build,Vortex.build)
    assert.equal(Vortex.build.stats[4],5)
    assert.equal(Vortex.pilot.ballast.pilot.prismarc.rules.regular,'Gyreregular')
    assert.equal(Rapid5.ballast.pilot.prismarc.rules.regular,'Orbit')
  }
  assert.ok(valid(origin(template(c),c.kind)))
  for(const g of c.preload??[])assert.ok(g.kind===c.kind&&valid(g)&&(!g.net||c.dynamic))
  return generations*2*(first*population+deep*keep)
}
const template=c=>c.loadout?c.bench.Rapid5.ballast.pilot:c.bench.Windrose
// In the original search the evolved expert played inside Windrose.
// Neap trains inside the deployed build, preserving all other branches,
// including the original two-tick specialist and outer corrections.
export function contestant(c,g){
  if(!c.loadout)return g?compose(template(c),[g]):template(c)
  if(c.loadout!=='Vortex')throw Error('Unexpected Gyre loadout')
  const w=c.bench.Vortex
  if(!g)return w
  if(g.kind!=='regular')throw Error('Expected full-rate response')
  const {pilot}=w,{ballast}=pilot,p=ballast.pilot,a=p.prismarc
  const experts={...a.experts,Gyreregular:specialist(template(c),g)}
  const inner={...p,prismarc:{...a,experts}}
  return {...w,pilot:{...pilot,ballast:{...ballast,pilot:inner}}}
}
export function play(c,task,g){
  const enemy=task.ghost?contestant(c,task.ghost):c.bench[task.enemy]
  const box={limit:c.limit,players:{Actor:contestant(c,g)},bench:{[task.enemy]:enemy}}
  const [score,ticks,,self,other]=match(box,task,'Actor')
  return [score,ticks,Math.round(100*clip((self-other)/178))]
}
if(!isMainThread&&workerData?.gyre){
  const c=workerData.gyre
  parentPort.on('message',([task,g])=>parentPort.postMessage(play(c,task,g)))
}
export function rank(rows,c){
  // Average the starts at fixed rival first. Give the worst quarter some
  // additional weight so beating one weak opponent cannot decide a round.
  const rivals={},totals=[0,0,0]
  let total=0,balanced=0
  for(const [i,[r,t,adv]] of rows.entries()){
    const cell=rivals[c[i>>1].enemy]??={sum:0,n:0}
    const score=r+.32*adv/100
    total+=score
    cell.sum+=score;cell.n++
    totals[1-r]++
  }
  const values=Object.values(rivals).map(v=>v.sum/v.n).sort((a,b)=>a-b)
  const tail=values.slice(0,Math.ceil(values.length/4))
  for(const x of tail)balanced+=x/tail.length
  return {score:.8*total/rows.length+.2*balanced,totals}
}
export function generation(c,i,previous){
  const random=rng(c.seed+911*Math.imul(i+1,1999))
  const pick=l=>l[Math.floor(random()*l.length)]
  const base=origin(template(c),c.kind),ids=Object.keys(c.bench)
  const elite=previous?.elite??[...(c.preload??[]),base]
  const recent=previous?.recent??[]
  const effort=previous?.effort??Object.fromEntries(ids.map(k=>[k,.5]))
  const genes=[null,...elite.slice(0,Math.max(1,Math.floor(c.keep/2)))]
  const unique=new Set(genes.map(digest))
  for(let tries=0;genes.length<c.population&&tries<500;tries++){
    const a=pick(random()<.14?[base]:elite)
    const g=mutate(a,pick(elite),random,c.dynamic,(.6+.95*random())*(1-.55*i/c.generations),
      c.seed<1761000000)
    const id=digest(g)
    if(!unique.has(id)){
      assert.ok(valid(g))
      unique.add(id);genes.push(g)
    }
  }
  assert.equal(genes.length,c.population)
  let next=c.seed+i*(c.first+c.deep)
  const sample=()=>{
    const weights=ids.map(k=>.15+(1-effort[k])**2)
    let target=random()*weights.reduce((s,x)=>s+x,0)
    for(const [k,w] of weights.entries())if((target-=w)<=0)return ids[k]
    return ids.at(-1)
  }
  const tasks=n=>{
    const modeOffset=Math.floor(random()*c.conditions.length)
    return Array.from({length:n},(_,j)=>{
      const seed=next++,condition=c.conditions[(j+modeOffset)%c.conditions.length]
      if(j%5===3&&recent.length)return {enemy:'Archive',condition,seed,ghost:pick(recent)}
      const enemy=j%5===0?(c.loadout??'Windrose'):j%5===1?pick(ids):sample()
      return {enemy,condition,seed}
    })
  }
  return {genes,first:tasks(c.first),deep:tasks(c.deep)}
}
export function sorted(genes,schedule,rows){
  return genes.map((g,i)=>({i,g,...rank(rows[i],schedule)})).sort((a,b)=>b.score-a.score||a.i-b.i)
}
export function shortList(c,spec,records){
  const next=sorted(spec.genes,spec.first,records).filter(x=>x.g).map(x=>x.i).slice(0,c.keep-1)
  if(!next.includes(1))next[next.length-1]=1
  return [0,...next]
}
export function advance(c,spec,q,previous){
  const last=shortList(c,spec,q.first)
  const ranked=sorted(last.map(i=>spec.genes[i]),spec.deep,q.deep)
  const best=ranked.find(x=>x.g)
  const elite=ranked.filter(x=>x.g).slice(0,Math.max(1,Math.floor(c.keep/2))).map(x=>x.g)
  const effort={...previous?.effort}
  for(const key of Object.keys(c.bench))effort[key]??=.5
  for(const [i,[r]] of q.deep[best.i].entries()){
    const k=spec.deep[i>>1].enemy
    if(k!=='Archive')effort[k]=.89*effort[k]+.11*(1+r)/2
  }
  return {elite,recent:[...(previous?.recent??[]).slice(-9),best.g],effort,
    selected:last[best.i],points:best.score,control:ranked.find(x=>!x.g).score}
}
export function audit(c,q,partial=false){
  const expected=checkConfig(c)
  assert.equal(q.hash,digest(c))
  assert.ok(q.history.length<=c.generations)
  assert.equal(q.done,q.history.length===c.generations)
  if(!partial)assert.equal(q.done,true)
  let jobs=0,ticks=0,prior
  for(const [i,h] of q.history.entries()){
    const spec=generation(c,i,prior)
    assert.equal(h.signature,digest(spec))
    for(const k of ['first','deep']){
      assert.equal(h[k].length,k==='first'?c.population:c.keep)
      for(const arm of h[k]){
        assert.equal(arm.length,spec[k].length*2)
        for(const values of arm){
          assert.equal(values.length,3)
          const [r,t,v]=values
          assert.ok([-1,0,1].includes(r)&&Number.isInteger(t)&&t>0&&t<=c.limit)
          assert.ok(Number.isInteger(v)&&Math.abs(v)<=100&&v*r>=0)
          jobs++;ticks+=t
        }
      }
    }
    prior=advance(c,spec,h,prior)
    assert.equal(h.state,digest(prior))
  }
  if(!partial)assert.equal(jobs,expected)
  assert.deepEqual([jobs,ticks],[q.usage.jobs,q.usage.ticks])
  assert.deepEqual(q.state,prior)
  return prior
}
export async function search(c,path,until=c.generations){
  checkConfig(c)
  const workers=Math.min(14,availableParallelism(),Number(process.env.S4_MAX_WORKERS||1))
  assert.ok(Number.isInteger(workers)&&workers>0)
  const pool=workers<=1?[]:Array.from({length:workers},()=>new Worker(new URL(import.meta.url),{workerData:{gyre:c}}))
  const q={hash:digest(c),history:[],usage:{workers,jobs:0,ticks:0,ms:0},done:false}
  const begin=performance.now()
  async function batch(genes,plans){
    const count=2*plans.length,total=genes.length*count
    const records=genes.map(()=>Array(count))
    let next=0
    await Promise.all((pool.length?pool:[null]).map(async worker=>{
      while(next<total){
        const n=next++,arm=n%genes.length,j=Math.floor(n/genes.length)
        const task={...plans[j>>1],seat:j&1}
        if(worker){
          worker.postMessage([task,genes[arm]])
          records[arm][j]=(await once(worker,'message'))[0]
        }else records[arm][j]=play(c,task,genes[arm])
        q.usage.jobs++
        q.usage.ticks+=records[arm][j][1]
      }
    }))
    return records
  }
  try{
    if(path&&existsSync(file(path))){
      const input=read(path)
      audit(c,input,true)
      assert.ok(!input.done)
      Object.assign(q,input)
    }
    const before=q.usage.ms
    q.usage.workers=workers
    for(let i=q.history.length;i<Math.min(until,c.generations);i++){
      if(existsSync(file('runs/s7/STOP')))break
      const spec=generation(c,i,q.state)
      const first=await batch(spec.genes,spec.first)
      const deep=await batch(shortList(c,spec,first).map(j=>spec.genes[j]),spec.deep)
      const step={first,deep,signature:digest(spec)}
      q.state=advance(c,spec,step,q.state)
      step.state=digest(q.state)
      q.history.push(step)
      q.usage.ms=before+Math.round(performance.now()-begin)
      q.done=i+1===c.generations
      if(path)save(path,q)
      console.log('Gyre',i+1,'jobs',q.usage.jobs,'ticks',q.usage.ticks,'ms',q.usage.ms,
        'train',q.state.points.toFixed(4),'control',q.state.control.toFixed(4))
    }
    audit(c,q,true)
    return q
  }finally{await Promise.all(pool.map(w=>w.terminate()))}
}
