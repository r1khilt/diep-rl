// Centered house points form a symmetric zero-sum game. Loss aversion
// stays outside this matrix because it would break antisymmetry.
import {solve,responses,cycles} from '../exploiters/equilibrium.js'
import {weights} from './panel.js'
import {stream} from './inference.js'

export function payoff(panel,field,variant,draw=panel.starts.map((_,i)=>i)){
  const variants=variant===2?[0,1]:[variant]
  return field.map(i=>field.map(j=>{
    if(i===j)return 0
    let s=0
    for(const v of variants){
      const row=panel.data[v][i][j]
      for(const k of draw)s+=row[2*k]+row[2*k+1]
    }
    return s/(4*draw.length*variants.length)
  }))
}

function answer(ids,values){
  const m=Math.max(...values)
  return {advantage:m,score:.5+m,replies:ids.filter((_,i)=>values[i]>=m-1e-8)}
}
const policy=(ids,p)=>Object.fromEntries(ids.map((id,i)=>[id,p[i]]).filter(([,v])=>v>1e-8))

function heldOut(panel,v){
  // Use every original name here. No alias or cluster decision based on
  // the full match file is allowed to choose the training candidates.
  const field=panel.all.slice().sort((a,b)=>panel.ids[a]<panel.ids[b]?-1:1)
  const ids=field.map(i=>panel.ids[i])
  const n=panel.n,folds=Math.min(4,n),order=Array.from({length:n},(_,i)=>i)
  const random=stream(panel.seed^0x2c0816c)
  for(let k=n-1;k>=1;k--){
    const j=Math.floor((k+1)*random())
    ;[order[k],order[j]]=[order[j],order[k]]
  }
  const values=field.map(()=>0),details=[]
  let adaptive=0
  for(let k=0;k<folds;k++){
    const train=order.filter((_,i)=>i%folds!==k),test=order.filter((_,i)=>i%folds===k)
    const p=solve(payoff(panel,field,v,train)).weights
    const response=responses(payoff(panel,field,v,test),p)
    for(let j=0;j<field.length;j++)values[j]+=response[j]*test.length/n
    adaptive+=Math.max(...response)*test.length/n
    details.push({hold:test.map(i=>panel.starts[i]),mix:policy(ids,p),test:answer(ids,response)})
  }
  return {fixedReply:answer(ids,values),adaptiveAdvantage:adaptive,folds:details}
}

export function population(panel,family,v,reps=300){
  const field=family.unique,ids=field.map(i=>panel.ids[i]),matrix=payoff(panel,field,v)
  const pure=Object.fromEntries(ids.map((id,i)=>[id,answer(ids,matrix.map(row=>row[i]))]))
  const {weights:mix,exploitability}=solve(matrix)
  const alternatives={}
  for(const [key,kind,group] of [['league','league'],['classes','class'],['families','class',true]]){
    const prior=weights(panel,field,kind,group?family.bucket:null)
    const floor=solve(matrix,.1,prior).weights
    alternatives[key]={uniform:answer(ids,responses(matrix,prior)),floorMix:policy(ids,floor),
      againstFloor:answer(ids,responses(matrix,floor))}
  }
  const transfers={}
  for(const [i,label] of ['native','settled'].entries()){
    transfers[label]=answer(ids,responses(payoff(panel,field,i),mix))
  }
  // Refit on complete resampled starts, never on individual games.
  // Inclusion rates indicate instability under ties and sampling noise.
  const random=stream(panel.seed^0x593f818),usage=field.map(()=>0),frozen=[]
  for(let r=0;r<reps;r++){
    const draw=Array.from({length:panel.n},()=>Math.floor(random()*panel.n))
    const test=payoff(panel,field,v,draw),fit=solve(test).weights
    for(let i=0;i<field.length;i++)if(fit[i]>1e-6)usage[i]++
    frozen.push(Math.max(...responses(test,mix)))
  }
  frozen.sort((a,b)=>a-b)
  const sensitivity={reps,refitInclusion:policy(ids,usage.map(n=>n/reps)),
    frozenMedian:frozen[Math.floor(reps/2)],frozenP95:frozen[Math.ceil(.95*reps)-1]}
  const c=cycles(matrix)
  const cycle={share:c.cyclicShare,count:c.triangles,
    strongest:c.strongest&&{...c.strongest,ids:c.strongest.ids.map(i=>ids[i])}}
  return {ids,matrix,pure,mix:policy(ids,mix),exploitability,alternatives,transfers,sensitivity,cycle,
    crossfit:heldOut(panel,v)}
}
