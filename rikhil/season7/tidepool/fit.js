import {read,save} from '../../season6/common.js'
import {features,logOdds} from './gate.js'
const modes=['burst','reduced','heavy','jitter','uneven','loss']
const data=modes.map(k=>read('season7/tidepool/train-'+k+'.json'))
const delta=([a,b])=>(b.result-a.result)/2
const totals=data.map(rows=>rows.reduce((s,p)=>s+delta(p),0))
const best=totals.indexOf(Math.max(...totals))
function signature(rows){
 const freq=Array(9).fill(1),aim=Array(12).fill(0),move=Array(12).fill(0)
 let n=9,m=0
 for(const [a] of rows){
  if(!a.samples.length)continue
  const x=features(a.samples.at(-1).slice(1))
  x.gaps.forEach((v,j)=>freq[j]+=v)
  x.aim.forEach((v,j)=>aim[j]+=v*x.shots)
  x.move.forEach((v,j)=>move[j]+=v*x.n)
  n+=x.n;m+=x.shots
 }
 return {logFreq:freq.map(v=>Math.log(v/n)),aim:aim.map(v=>v/Math.max(1,m)),move:move.map(v=>v/(n-9))}
}
// Both seats of each start stay in one fold. The classifier target is the
// training distribution with the largest aggregate paired improvement.
function fit(mask){
 const folds=Array.from({length:4},(_,i)=>data.map(rows=>signature(rows.filter(([a])=>a.seed%4!==i))))
 const xs=[]
 for(const [idx,rows] of data.entries())for(const [a] of rows){
  if(!a.samples.length)continue
  const prefix=a.samples.filter(([t])=>t<=200)
  const samples=prefix.length?prefix:[a.samples[0]]
  for(const [, ...vec] of samples)xs.push({vec,target:idx===best,signatures:folds[a.seed%4],w:1/samples.length})
 }
 let winner
 for(const gap of mask==='actions'?[0]:[.45,.85,1.3]){
  for(const aim of mask==='gaps'?[0]:[.3,1,2.5]){
   for(const move of mask==='gaps'?[0]:[0,.5,2]){
    const param={gap,aim,move,best}
    let loss=0
    for(const x of xs){
     const h=logOdds({...param,signatures:x.signatures},x.vec)
     loss+=x.w*Math.log1p(Math.exp(x.target?-h:h))
    }
    if(!winner||loss<winner.loss)winner={...param,loss}
   }
  }
 }
 return {...winner,signatures:data.map(signature),threshold:-.85,min:8}
}
const models=Object.fromEntries(['full','gaps','actions'].map(k=>[k,fit(k)]))
save('season7/tidepool/fit.json',{modes,totals,models})
console.log(totals,models)
