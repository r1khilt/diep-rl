// Honest, multi-action regression forest. In every tree, both seats of
// a layout belong to one sample. One half chooses the partition and the
// other estimates the treatment effects, as in Athey & Imbens (2016).
import assert from 'node:assert/strict'
import {rng} from '../../sim/engine.js'
import {state} from './tree.js'
import {unpack} from '../tandem/archive.js'

const indices=Array.from({length:10},(_,i)=>i)
export function examples(records){
  const keys=new Set(),data=[]
  for(const {seed,seat,at,rows,history} of records){
    const k=2*seed+seat
    assert.ok(!keys.has(k))
    keys.add(k)
    if(at===null)continue
    const x=state(unpack(history))
    assert.ok(rows.length===11&&x.every(Number.isSafeInteger))
    const y=rows.slice(1).map(([r])=>r-rows[0][0])
    assert.ok(y.every(t=>Number.isInteger(t)&&Math.abs(t)<=2))
    data.push({seed,seat,x,y})
  }
  return data.sort((a,b)=>a.seed-b.seed||a.seat-b.seat)
}

export function divide(data,r){
  const seeds=[...new Set(data.map(q=>q.seed))]
  for(let i=seeds.length-1;i>0;i--){
    const j=Math.floor((i+1)*r())
    ;[seeds[i],seeds[j]]=[seeds[j],seeds[i]]
  }
  const left=new Set(seeds.slice(0,Math.floor(seeds.length/2)))
  return [data.filter(q=>left.has(q.seed)),data.filter(q=>!left.has(q.seed))]
}

function sums(rows){
  const sum=new Float64Array(10)
  for(const {y} of rows)for(let i=0;i<10;i++)sum[i]+=y[i]
  return sum
}
const split=(rows,k,t)=>[rows.filter(q=>q.x[k]<=t),rows.filter(q=>q.x[k]>t)]
function best(rows,random,min){
  const n=rows.length,total=sums(rows),left=new Float64Array(10)
  let best=0,cut
  // Favor splits which alter the choice of the best action, not only
  // those distinguishing easy positions from difficult ones.
  const parent=Math.max(0,...total)
  for(let j=0;j<44;j++){
    const k=Math.floor(random()*rows[0].x.length)
    const a=rows[Math.floor(random()*n)].x[k],b=rows[Math.floor(random()*n)].x[k]
    if(a===b)continue
    const threshold=Math.floor((a+b)*.5)
    let count=0
    left.fill(0)
    for(const {x,y} of rows)if(x[k]<=threshold){
      count++
      for(let i=0;i<10;i++)left[i]+=y[i]
    }
    if(count<min||n-count<min)continue
    let score=0,right=0
    for(let i=0;i<10;i++){
      score+=(left[i]-count*total[i]/n)**2
      right=Math.max(right,total[i]-left[i])
    }
    const contrast=score*n/(10*count*(n-count))
    const utility=Math.max(0,...left)+right-parent
    const value=contrast+.45*utility
    if(value>best){
      best=value
      cut=[k,threshold]
    }
  }
  return cut
}

export function forest(data,{trees=96,seed=1959600000,depth=6,min=12,shrink=6}={}){
  assert.ok([trees,seed,depth,min,shrink].every(Number.isSafeInteger)&&trees>=1&&trees<=256)
  assert.ok(depth>=1&&depth<=10&&min>=3&&shrink>=0&&data.length>=2)
  const r=rng(seed)
  const grow=(train,estimate,level,prior)=>{
    const n=estimate.length
    const sum=sums(estimate)
    const values=indices.map(i=>(sum[i]+prior[i]*shrink)/(n+shrink))
    const leaf=()=>values.map(x=>Math.round(4096*x))
    if(level===depth||train.length<min*2||n<4)return leaf()
    const test=best(train,r,min)
    if(!test)return leaf()
    const [left,right]=split(estimate,...test)
    // Do not inspect estimation outcomes to choose a split. Only
    // feature counts can stop a branch that has insufficient support.
    if(Math.min(left.length,right.length)<2)return leaf()
    const [a,b]=split(train,...test)
    return [...test,grow(a,left,level+1,values),grow(b,right,level+1,values)]
  }
  return Array.from({length:trees},()=>{
    const [train,estimate]=divide(data,r)
    return grow(train,estimate,0,indices.map(()=>0))
  })
}
