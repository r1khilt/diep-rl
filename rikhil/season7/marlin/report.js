import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {design,pilot} from './run.js'
import {digest} from '../matched.js'

const sum=values=>values.reduce((a,b)=>a+b,0)
export function contrast(rows,k){
  assert.ok(rows.length%2===0&&rows.length>2)
  const score=games=>games.filter(x=>x===1).length+.5*games.filter(x=>x===0).length
  const base=rows.map(r=>r[1][0][0]),arm=rows.map(r=>r[1][k][0])
  const n=rows.length,delta=(score(arm)-score(base))/n
  const clusters=[]
  for(let i=0;i<n;i+=2){
    const [q]=rows[i],[r]=rows[i+1]
    assert.equal(q.seat,0)
    assert.deepEqual({...q,seat:1},r)
    clusters.push((arm[i]+arm[i+1]-base[i]-base[i+1])/4)
  }
  const m=clusters.length
  const se=Math.sqrt(sum(clusters.map(q=>(q-delta)**2))/(m*(m-1)))
  const wdl=x=>[1,0,-1].map(q=>x.filter(y=>y===q).length)
  const round=x=>Math.round(x*1e5)/1e5
  return {n,windrose:wdl(base),marlin:wdl(arm),score:[score(base)/n,score(arm)/n].map(round),
    paired:wdl(arm.map((x,i)=>Math.sign(x-base[i]))),delta:round(delta),
    ci95:[delta-1.96*se,delta+1.96*se].map(round)}
}
export function report({rows,arms},detailed=false){
  const stats=arms.slice(1).map((_,i)=>contrast(rows,i+1))
  const trials=rows.length*arms.length,ticks=sum(rows.map(r=>sum(r[1].map(g=>g[1]))))
  const summary={trials,ticks,arms,stats,hash:digest(rows)}
  if(detailed)for(const field of ['mode','enemy']){
    summary[field]={}
    for(const key of new Set(rows.map(r=>r[0][field]))){
      summary[field][key]=contrast(rows.filter(r=>r[0][field]===key),1)
    }
  }
  return summary
}
if(import.meta.main){
  const fit=read('runs/s7/marlin-fit.json')
  assert.equal(fit.log.length,10)
  const summary={windrose:digest(pilot),fit:{
    hash:digest(fit),trials:fit.log.length*10*fit.starts*2,
    ticks:sum(fit.log.flatMap(r=>r.pool.map(q=>q.ticks))),
    scores:fit.log.map(r=>r.pool.map(q=>q.score))
  }}
  for(const key of process.argv.slice(2)){
    const raw=read('runs/s7/marlin-'+key+'.json')
    const {tasks,arms}=design(key)
    assert.deepEqual(tasks,raw.rows.map(r=>r[0]))
    assert.deepEqual(arms,raw.arms)
    for(const [,games] of raw.rows){
      assert.equal(games.length,arms.length)
      for(const [r,t] of games)assert.ok([-1,0,1].includes(r)&&Number.isInteger(t)&&t>0&&t<=1500)
    }
    summary[key]=report(raw,raw.arms.length===2)
    console.log(key,summary[key].stats.map(s=>[s.delta,...s.ci95]))
  }
  save('season7/marlin/report.json',summary)
}
