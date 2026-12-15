// Learn paired option advantages. Partition by layout, so both seats
// always land on the same side of the structure / estimation split.
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {file,read,save} from '../../season6/common.js'
import {rng} from '../../sim/engine.js'
import {digest} from '../matched.js'
import {manifest} from '../gust/data.js'
import {auditManifest} from '../gust/archive.js'
import {schedule} from '../gust/shard.js'
import {validateForest} from './policy.js'
import {config} from './data.js'

export const path=stage=>'season7/vesper/'+stage+'-fit.json'
export const settings=Object.freeze({seed:2008655000,trees:48,depth:5,thresholds:36,prior:12})
export function examples(stage){
  const m=manifest(stage,config)
  const records=[]
  for(const part of m.shards){
    const q=read('runs/s7/'+part.name+'.json')
    for(const [seed,seat,group] of q.records){
      if(group.length===1)continue
      const [t,,,data]=group[0].rows[0]
      const x=Buffer.from(data,'base64').subarray(0,40).toString('base64')
      const y=Array(11)
      for(const game of group)y[game.rows[0][1]]=game.result
      records.push([seed,seat,t,x,y])
    }
  }
  records.sort((a,b)=>a[0]-b[0]||a[1]-b[1])
  return {manifest:m,records}
}
export function recover(stage,archive){
  const {manifest:m,records}=archive,counts=auditManifest(stage,m,config)
  const available=new Map()
  for(const [i,q] of m.shards.entries()){
    const c=config(stage,i)
    for(const {seed,seat} of schedule(c))available.set(2*seed+seat,i)
    assert.equal(q.decisions,q.active*11)
  }
  const active=m.shards.map(()=>0),changed=active.slice()
  let previous=-1
  const rows=records.map(([seed,seat,t,data,y])=>{
    const k=2*seed+seat
    assert.ok(Number.isSafeInteger(seed)&&(seat===0||seat===1)&&k>previous&&available.has(k))
    previous=k
    const i=available.get(k)
    assert.ok(Number.isInteger(t)&&t>=600&&t<config(stage,i).limit)
    const v=Buffer.from(data,'base64')
    assert.equal(v.toString('base64'),data)
    const x=new Int8Array(v)
    assert.ok(x.length===40&&x.every(b=>Math.abs(b)<=120)&&x[26]===60)
    assert.ok(Array.isArray(y)&&y.length===11&&y.every(b=>[-1,0,1].includes(b)))
    active[i]++
    changed[i]+=+y.some(b=>b!==y[0])
    const z=y.slice(1).flatMap(b=>[b-y[0],+(b===-1)-+(y[0]===-1)])
    return {seed,x,z}
  })
  assert.deepEqual(active,m.shards.map(q=>q.active))
  assert.deepEqual(changed,m.shards.map(q=>q.informative))
  assert.ok(rows.length>=2&&rows.length===counts.active)
  return rows
}

const blank=()=>Array(20).fill(0)
function totals(rows){
  const sums=blank()
  for(const {z} of rows)for(let i=0;i<20;i++)sums[i]+=z[i]
  return sums
}
function mean(rows,parent=blank(),prior=0){
  return totals(rows).map((s,i)=>(s+parent[i]*prior)/(rows.length+prior))
}
export function partition(rows,random){
  const keys=[...new Set(rows.map(q=>q.seed))]
  for(let i=keys.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1))
    ;[keys[i],keys[j]]=[keys[j],keys[i]]
  }
  const left=new Set(keys.slice(0,Math.floor(keys.length/2)))
  return [rows.filter(q=>left.has(q.seed)),rows.filter(q=>!left.has(q.seed))]
}
function tree(structure,estimate,random,depth=0,parent=blank()){
  // No estimation labels enter split selection. An empty estimation leaf
  // inherits its parent's estimate, avoiding extreme single-example votes.
  const avg=mean(estimate,parent,settings.prior)
  const min=Math.min(20,Math.max(3,Math.round(Math.sqrt(structure.length)*.6)))
  if(depth>=settings.depth||structure.length<min*2)return avg
  const total=totals(structure)
  let score=0,best
  for(let i=0;i<settings.thresholds;i++){
    const j=Math.floor(random()*40),v=structure[Math.floor(random()*structure.length)].x[j]
    const sums=blank()
    let n=0
    for(const q of structure)if(q.x[j]<=v){
      n++
      for(let k=0;k<20;k++)sums[k]+=q.z[k]
    }
    const m=structure.length-n
    if(n<min||m<min)continue
    let gain=0
    for(let k=0;k<20;k++){
      const diff=sums[k]/n-(total[k]-sums[k])/m
      gain+=diff*diff
    }
    gain*=n*m/structure.length
    if(gain>score){score=gain;best=[j,v]}
  }
  if(!best)return avg
  const [j,v]=best
  const child=left=>{
    const accept=q=>(q.x[j]<=v)===left
    return tree(structure.filter(accept),estimate.filter(accept),random,depth+1,avg)
  }
  return [j,v,child(true),child(false)]
}
export function fit(rows){
  const random=rng(settings.seed),trees=[]
  for(let i=0;i<settings.trees/2;i++){
    const [a,b]=partition(rows,random)
    trees.push(tree(a,b,random),tree(b,a,random))
  }
  return validateForest({version:1,trees})
}
export function audit(stage,packet=read(path(stage))){
  const rows=recover(stage,packet)
  assert.deepEqual(packet.settings,settings)
  const model=fit(rows)
  assert.equal(digest(model),packet.hash)
  assert.equal(digest(packet.records),packet.recordsHash)
  const pooled={version:1,trees:[mean(rows)]}
  return {model,pooled,counts:packet.manifest.counts}
}
if(import.meta.main){
  const [op,stage]=process.argv.slice(2)
  config(stage)
  assert.ok(['export','verify','runtime'].includes(op))
  if(op==='export'){
    const raw=examples(stage),model=fit(recover(stage,raw))
    const packet={...raw,settings,hash:digest(model),recordsHash:digest(raw.records)}
    audit(stage,packet)
    if(existsSync(file(path(stage)))){
      // Raw files include elapsed times. Identical runs can have different
      // file checksums, while the training examples and model must match.
      const prior=read(path(stage))
      audit(stage,prior)
      const omitTimes=p=>({...p,manifest:{...p.manifest,
        shards:p.manifest.shards.map(({sha256,...rest})=>rest)}})
      assert.deepEqual(omitTimes(packet),omitTimes(prior))
    }
    else save(path(stage),packet)
  }
  const {model,pooled,counts}=audit(stage)
  if(op==='runtime'){
    const dest='season7/vesper/'+stage+'-policy.json'
    if(existsSync(file(dest)))assert.deepEqual(read(dest),model)
    else save(dest,model)
  }
  console.log(stage,counts,digest(model),pooled.trees[0].map(q=>q.toFixed(3)).join(' '))
}
