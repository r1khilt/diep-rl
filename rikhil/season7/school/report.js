import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {design,verify} from './evaluate.js'
import {rng} from '../../sim/engine.js'

const sum=a=>a.reduce((x,y)=>x+y,0)
const pct=x=>Math.round(1e5*x)/1e5
const result=(row,k)=>row[1][k][0]
const points=(row,k)=>(result(row,k)+1)/2
const score=(rows,k)=>sum(rows.map(r=>points(r,k)))/rows.length
const wdl=(rows,k)=>[1,0,-1].map(z=>rows.filter(r=>result(r,k)===z).length)
// Resample whole starting layouts within each rival and delivery mode.
// Never split a seat pair, and use the same indices for both controllers.
export function paired(rows,k=1,ref=0){
  const groups=new Map()
  const signs=[0,0,0]
  for(let i=0;i<rows.length;i+=2){
    const [a]=rows[i],[b]=rows[i+1]
    assert.equal(a.seat,0)
    assert.deepEqual({...a,seat:1},b)
    const key=a.enemy+'-'+a.mode
    if(!groups.has(key))groups.set(key,[])
    let difference=0
    for(const r of [rows[i],rows[i+1]]){
      const q=points(r,k)-points(r,ref)
      signs[1-Math.sign(q)]++
      difference+=q
    }
    groups.get(key).push(difference)
  }
  const random=rng(1917000000)
  const draws=Array.from({length:4000},()=>{
    let q=0
    for(const v of groups.values())for(let i=0;i<v.length;i++)q+=v[Math.floor(random()*v.length)]
    return q/rows.length
  }).sort((a,b)=>a-b)
  const x=score(rows,ref),y=score(rows,k)
  return {n:rows.length,ref,arm:k,wdl:[wdl(rows,ref),wdl(rows,k)],points:[pct(x),pct(y)],
    delta:pct(y-x),ci95:[pct(draws[100]),pct(draws[3899])],signs}
}
export function summarize(stage,raw){
  verify(stage,raw)
  const {rows,arms}=raw
  const summary={trials:rows.length*arms.length,ticks:sum(rows.flatMap(r=>r[1].map(q=>q[1]))),
    hash:digest(rows),arms:arms.map(digest),points:arms.map((_,j)=>pct(score(rows,j)))}
  if(['fresh','altered','ablate'].includes(stage)){
    summary.paired=paired(rows)
    if(stage==='fresh')summary.osprey=paired(rows,1,2)
    for(const field of ['mode','enemy']){
      const values=new Set(rows.map(r=>r[0][field]))
      summary[field]=Object.fromEntries([...values].map(v=>[v,paired(rows.filter(r=>r[0][field]===v))]))
    }
  }
  return summary
}
export function unpack(stage,evidence){
  const {tasks,arms}=design(stage)
  assert.equal(evidence.length,tasks.length)
  const rows=tasks.map((task,i)=>[task,evidence[i].map(q=>[Math.floor(q/1501)-1,q%1501])])
  return {rows,arms}
}
if(import.meta.main){
  const fit=read('runs/s7/school-fit.json')
  assert.equal(fit.log.length,10)
  const evidence={},report={fit:{hash:digest(fit),trials:9600,
    ticks:sum(fit.log.flatMap(r=>r.pool.map(a=>a.ticks))),
    scores:fit.log.map(r=>r.pool.map(a=>a.score)),means:fit.log.map(q=>q.mean)}}
  for(const stage of ['gear','aim','orbit','select','fresh','altered','ablate']){
    const raw=read('runs/s7/school-'+stage+'.json')
    report[stage]=summarize(stage,raw)
    if(report[stage].paired){
      evidence[stage]=raw.rows.map(r=>r[1].map(([outcome,ticks])=>(outcome+1)*1501+ticks))
      assert.deepEqual(unpack(stage,evidence[stage]),raw)
      console.log(stage,report[stage].paired,report[stage].osprey??'')
    }
  }
  const studies=Object.values(report)
  report.total={trials:sum(studies.map(q=>q.trials)),ticks:sum(studies.map(q=>q.ticks))}
  save('season7/school/evidence.json',evidence)
  save('season7/school/report.json',report)
  console.log(report.total)
}
