// Resample the entire opening across both seats, every opponent, every
// pilot, and both spawn controls. Opponents are fixed, not IID replicates.
import assert from 'node:assert/strict'
import {mean,weights} from './panel.js'

export function stream(seed){
  let state=seed
  return ()=>{
    state=(state+0x6d2b79f5)|0
    let z=Math.imul(state^state>>>15,state|1)
    z^=z+Math.imul(z^z>>>7,z|61)
    return ((z^z>>>14)>>>0)/4294967296
  }
}

export function bootstrap(n,seed,reps=4000){
  assert.ok(Number.isInteger(reps)&&reps>=40)
  const random=stream(seed),draws=new Uint32Array(n*reps)
  for(let i=0;i<draws.length;i++)draws[i]=Math.floor(random()*n)
  const errors=new Float64Array(reps)
  const interval=(rows,joint=false)=>{
    assert.equal(rows.length,n)
    const center=mean(rows),q=new Float64Array(reps)
    let at=0
    for(let j=0;j<reps;j++){
      let total=0
      for(let t=0;t<n;t++)total+=rows[draws[at++]]
      q[j]=total/n
      if(joint)errors[j]=Math.max(errors[j],Math.abs(q[j]-center))
    }
    q.sort()
    return {mean:center,lo:q[Math.floor(reps*.025)],hi:q[Math.ceil(reps*.975)-1]}
  }
  return {interval,critical:()=>errors.slice().sort()[Math.ceil(.95*reps)-1]}
}

const average=(x,y)=>x.map((v,i)=>(v+y[i])/2)
const subtract=(x,y)=>x.map((v,i)=>v-y[i])
function measurements(panel,v,i,rivals,w){
  const points=new Float64Array(panel.n),losses=new Float64Array(panel.n)
  for(const [k,j] of rivals.entries()){
    const pair=panel.data[v][i][j]
    for(let t=0;t<panel.n;t++){
      const a=pair[2*t],b=pair[2*t+1]
      points[t]+=w[k]*(2+a+b)/4
      losses[t]+=w[k]*(Number(a===-1)+Number(b===-1))/2
    }
  }
  const wins=points.map((p,t)=>2*p-1+losses[t])
  const risk=wins.map((x,t)=>x-2*losses[t])
  return {points,wins,losses,risk}
}

export function sample(panel,v,i,rivals,kind,bucket=null){
  const w=weights(panel,rivals,kind,bucket)
  if(v!==2)return measurements(panel,v,i,rivals,w)
  const a=measurements(panel,0,i,rivals,w),b=measurements(panel,1,i,rivals,w)
  return Object.fromEntries(Object.keys(a).map(k=>[k,average(a[k],b[k])]))
}

// Paired comparison puts the challenger and reference on exactly the same
// opponents. Their own duel is reported separately, without a fictitious
// mirror row. Intervals use challenger minus reference throughout.
export function compare(panel,family,v,i,ref,boot){
  const rivals=family.unique.filter(j=>j!==i&&j!==ref)
  const result={opponents:rivals.map(j=>panel.ids[j]),classCount:new Set(rivals.map(j=>panel.classes[j])).size}
  for(const [name,kind,group] of [['league','league'],['classes','class'],['balanced','balanced'],
      ['clusterLeague','league',true],['clusterClasses','class',true]]){
    const bucket=group?family.bucket:null
    const a=sample(panel,v,i,rivals,kind,bucket),b=sample(panel,v,ref,rivals,kind,bucket)
    const delta=boot.interval(subtract(a.points,b.points),!group)
    result[name]={challenger:mean(a.points),reference:mean(b.points),delta}
    if(!group)for(const k of ['wins','losses','risk'])
      result[name][k]=boot.interval(subtract(a[k],b[k]))
  }
  result.direct=boot.interval(sample(panel,v,i,[ref],'league').points)
  return result
}

export function standing(panel,family,v,i,boot){
  const rivals=family.unique.filter(j=>j!==i)
  const classes=sample(panel,v,i,rivals,'class'),league=sample(panel,v,i,rivals,'league')
  const raw=sample(panel,v,i,panel.all.filter(j=>j!==i),'league')
  const group=sample(panel,v,i,rivals,'balanced',family.bucket)
  return {raw:mean(raw.points),league:boot.interval(league.points),classes:boot.interval(classes.points),
    balanced:boot.interval(average(classes.points,league.points)),
    clusterBalanced:boot.interval(group.points),
    wins:mean(league.wins),losses:mean(league.losses),risk:mean(league.risk),
    classRisk:mean(classes.risk),opponents:rivals.length,
    classCount:new Set(rivals.map(j=>panel.classes[j])).size}
}

export function intervals(contrasts,critical){
  for(const row of contrasts)for(const key of ['league','classes','balanced']){
    const m=row[key].delta.mean
    row[key].simultaneous={lo:Math.max(-1,m-critical),hi:Math.min(1,m+critical)}
  }
}
