// Direct policy learning from paired potential outcomes. Only camera
// features are available to a policy. Folds hold out entire opponents.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {rng} from '../../sim/engine.js'
import {digest} from '../matched.js'
import {divide} from '../luff/fit.js'
import {choose,names} from './index.js'
import {rows,training} from './collect.js'

const sum=xs=>xs.reduce((a,b)=>a+b,0)
const value=xs=>xs.reduce((s,q)=>s+q.y,0)
const gain=(p,data)=>sum(data.map(r=>choose(p,r.x)?r.y:0))
const cuts=Array.from({length:9},(_,i)=>Math.round(1000*(i-.5)/7))
function threshold(data){
  // Fit a monotone cut on the measured speed. Include the constant
  // policies as endpoints, and fit the missing-value decision separately.
  let score=-Infinity,chosen
  for(const cut of cuts)for(const fallback of [false,true]){
    const config={cut,fallback},s=gain(config,data)
    if(s>score){score=s;chosen=config}
  }
  return chosen
}

function ridge(data,lambda,mask){
  // Center and normalize each sensor, solve the normal equations by
  // Cholesky decomposition, then fold scaling into a 24-input affine map.
  const N=names.length,n=data.length
  const mu=Array.from({length:N},(_,j)=>sum(data.map(r=>r.x[j]))/n)
  const scale=mu.map((m,j)=>Math.max(1,Math.sqrt(sum(data.map(r=>(r.x[j]-m)**2))/n)))
  const L=mu.map(()=>new Float64Array(N)),h=new Float64Array(N)
  const mean=value(data)/n
  for(const {x,y} of data){
    const a=mu.map((m,j)=>mask&&j<4?0:(x[j]-m)/scale[j])
    for(let j=0;j<N;j++){
      h[j]+=a[j]*(y-mean)
      for(let k=0;k<=j;k++)L[j][k]+=a[j]*a[k]
    }
  }
  for(let j=0;j<N;j++){
    L[j][j]+=lambda*n
    for(let k=0;k<=j;k++){
      let v=L[j][k]
      for(let i=0;i<k;i++)v-=L[j][i]*L[k][i]
      L[j][k]=j===k?Math.sqrt(v):v/L[k][k]
    }
    for(let k=0;k<j;k++)h[j]-=L[j][k]*h[k]
    h[j]/=L[j][j]
  }
  for(let j=N-1;j>=0;j--){
    for(let k=j+1;k<N;k++)h[j]-=L[k][j]*h[k]
    h[j]/=L[j][j]
  }
  const coefficients=mu.map((_,j)=>h[j]/scale[j]+0)
  const intercept=mean-sum(mu.map((v,j)=>v*coefficients[j]))
  return {coefficients,intercept,margin:0}
}
function forest(data){
  const random=rng(2141700000)
  const grow=(structure,estimate,depth,prior)=>{
    const prediction=(value(estimate)+30*prior)/(30+estimate.length)
    const leaf=()=>Math.round(prediction*65536)+0
    const n=structure.length
    if(n<110||depth>=4)return leaf()
    let best=0,cut
    const total=value(structure)
    for(let t=0;t<32;t++){
      const j=t<6?0:Math.floor(random()*names.length)
      const pivot=()=>structure[Math.floor(n*random())].x[j]
      const mid=Math.floor((pivot()+pivot())/2)
      let count=0,score=0
      for(const q of structure)if(q.x[j]<=mid){count++;score+=q.y}
      if(count<45||n-count<45)continue
      const separation=(score-count*total/n)**2*n/(count*(n-count))
      const decision=Math.max(0,score)+Math.max(0,total-score)-Math.max(0,total)
      const quality=separation+.05*decision
      if(quality>best){best=quality;cut=[j,mid]}
    }
    if(!cut)return leaf()
    const [j,mid]=cut
    const split=a=>[a.filter(q=>q.x[j]<=mid),a.filter(q=>q.x[j]>mid)]
    const [left,right]=split(estimate)
    if(left.length<15||right.length<15)return leaf()
    const [a,b]=split(structure)
    return [j,mid,grow(a,left,depth+1,prediction),grow(b,right,depth+1,prediction)]
  }
  const trees=Array.from({length:80},()=>{
    const [a,b]=divide(data,random)
    return grow(a,b,0,0)
  })
  return {trees,margin:0}
}
export function fit(data){
  const train=data.filter(q=>q.x)
  assert.ok(train.length>=400)
  return {Speed:threshold(train),Linear:ridge(train,.25,false),Blind:ridge(train,.25,true),Forest:forest(train)}
}
export function held(data=rows()){
  const policies={},ids=[...new Set(data.map(r=>r.enemy))]
  for(const enemy of ids){
    const rest=data.filter(q=>q.enemy!==enemy)
    const test=data.filter(q=>q.enemy===enemy)
    assert.ok(rest.length+test.length===data.length&&test.length>0)
    policies[enemy]=fit(rest)
  }
  const predictions={}
  for(const id of Object.keys(policies[ids[0]])){
    const choices=data.map(r=>Number(choose(policies[r.enemy][id],r.x)))
    const g=choices.map((c,i)=>training[c?'Gyre5':'Base5'][i])
    const points=sum(g.map(q=>(1+q.result)/2))
    predictions[id]={choices:choices.join(''),points}
  }
  return {source:digest(data),cuts:ids.map(k=>policies[k].Speed),predictions}
}
const dest='season7/foil/'
export const load=()=>read(dest+'model.json')
if(import.meta.main){
  const op=process.argv[2]??'verify',data=rows()
  assert.ok(['fit','verify'].includes(op))
  const model=fit(data),report=held(data)
  if(op==='fit'){
    save(dest+'model.json',model)
    save(dest+'folds.json',report)
  }
  assert.deepEqual(load(),model)
  assert.deepEqual(read(dest+'folds.json'),report)
  console.log('Folds',report.cuts.map(q=>q.cut))
  console.log('Model',model.Speed)
  for(const [id,p] of Object.entries(model)){
    const {points,choices}=report.predictions[id]
    console.log(id,'fit gain',gain(p,data),'crossfit points',points,'uses',choices.split('1').length-1)
  }
}
