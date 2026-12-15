import assert from 'node:assert/strict'
import {rng} from '../../sim/engine.js'
import {summarize} from '../league.js'
import {interval,score} from '../stats.js'

// Bounded scores averaged over independent starts. Inverting two
// Chernoff tail bounds remains non-degenerate after a perfect sweep.
export function bounds(mean,n){
  assert.ok(Number.isInteger(n)&&n>0&&mean>=0&&mean<=1)
  const kl=p=>(mean?mean*Math.log(mean/p):0)+(mean<1?(1-mean)*Math.log((1-mean)/(1-p)):0)
  const tail=end=>{
    let a=mean,b=end
    for(let k=0;k<72;k++){
      const p=(a+b)/2
      if(kl(p)>Math.log(40)/n)b=p
      else a=p
    }
    return (a+b)/2
  }
  return {lo:tail(0),hi:tail(1)}
}
export function grouped(rows,ref){
  const id=r=>[r.seed,r.seat,r.enemy,r.fast].join('/')
  const values=new Map(ref?.map(r=>[id(r),score(r)])??[])
  const by=new Map()
  for(const r of rows){
    if(!by.has(r.enemy))by.set(r.enemy,new Map())
    const builds=by.get(r.enemy)
    if(!builds.has(r.fast))builds.set(r.fast,[])
    const value=score(r)-(ref?values.get(id(r)):0)
    assert.ok(Number.isFinite(value))
    builds.get(r.fast).push(value)
    values.delete(id(r))
  }
  assert.ok(!values.size&&by.size>0)
  const rngDraw=rng(1170090000)
  const cells=[]
  for(const builds of by.values())for(const games of builds.values()){
    cells.push([games,1/(by.size*builds.size*games.length)])
  }
  const mean=cells.reduce((s,[games,w])=>s+games.reduce((v,x)=>v+x*w,0),0)
  const samples=[]
  for(let i=0;i<4000;i++){
    let sum=0
    for(const [games,w] of cells)for(let j=0;j<games.length;j++)sum+=w*games[Math.floor(rngDraw()*games.length)]
    samples.push(sum)
  }
  samples.sort((a,b)=>a-b)
  return {mean,lo:samples[100],hi:samples[3899],starts:rows.length}
}
const paired=(a,b)=>interval(a,b,4000,1170090001)
function scoreline(rows){
  const overall=summarize(rows)
  const bootstrap=paired(rows)
  return {...overall,bootstrap,bounded:bounds(overall.points,bootstrap.starts)}
}
export function metrics(kind,rows,reference){
  if(kind==='script'){
    const classes={}
    for(const id of new Set(rows.map(r=>r.enemy))){
      const subset=rows.filter(r=>r.enemy===id)
      classes[id]={...summarize(subset),dodgeEnabled:subset.filter(g=>g.dodge).length,
        idle:subset.filter(g=>!g.activity.move).length,neverShot:subset.filter(g=>!g.activity.created).length,
        selfDamageGames:subset.filter(g=>g.activity.selfDamage>0).length,
        selfDamage:subset.reduce((a,g)=>a+g.activity.selfDamage,0)}
    }
    return {...summarize(rows),weighted:grouped(rows),classes,
      ...(reference?{vsSquall:grouped(rows,reference)}:{})}
  }
  if(kind==='switch'){
    const keys=id=>rows.filter(r=>r.enemy===id).map(r=>({...r,enemy:42}))
    const script=keys('Script'),camera=keys('Cross')
    return {script:scoreline(script),camera:scoreline(camera),delta:paired(camera,script)}
  }
  const result=scoreline(rows)
  if(reference)result.vsSquall=paired(rows,reference)
  for(const seat of [0,1])result['slot'+seat]=scoreline(rows.filter(r=>r.seat===seat))
  const sameSlot=seat=>rows.filter(r=>r.seat===seat).map(r=>({...r,seat:0}))
  result.seatEffect=paired(sameSlot(1),sameSlot(0))
  if(kind!=='booster')result.by=Object.fromEntries([...new Set(rows.map(r=>r.enemy))].map(id=>
    [id,scoreline(rows.filter(r=>r.enemy===id))]))
  return result
}
export function duplicates(subsets){
  const result=[]
  const ids=Object.keys(subsets)
  for(const [i,id] of ids.entries())for(const other of ids.slice(i+1)){
    const a=subsets[id],b=subsets[other]
    assert.equal(a.length,b.length)
    let same=0,strict=0
    for(let j=0;j<a.length;j++){
      if(a[j].result===b[j].result){
        same++
        if(a[j].ticks===b[j].ticks&&a[j].timeout===b[j].timeout)strict++
      }
    }
    result.push({id,other,games:a.length,same,strict})
  }
  return result
}
