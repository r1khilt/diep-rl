// Compare a native round robin against its paired settled replay.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {interval} from '../stats.js'
import {schedule,report} from './round.js'
import {summarize} from '../league.js'

export function compare(a,b){
  assert.equal(a.settle,false)
  assert.equal(b.settle,true)
  for(const key of ['seed','n','limit','players'])assert.deepEqual(a[key],b[key])
  const jobs=schedule(a.seed,a.n,a.players)
  for(const run of [a,b])assert.deepEqual(report(run.rows,jobs,a.seed),run.reports)
  for(const [i,g] of a.rows.entries()){
    const r=b.rows[i]
    assert.equal(g.side,r.side)
    assert.deepEqual(g.starts,r.starts)
  }
  const names=Object.keys(a.players)
  const scorecard={}
  for(const name of names){
    const rows=run=>run.rows.filter(g=>g.a===name||g.b===name).map(g=>g.a===name?
      {...g,enemy:g.b}:{...g,seat:1-g.seat,result:-g.result||0,enemy:g.a})
    const original=rows(a),settled=rows(b)
    const panels={}
    for(const [key,list] of [['native',original],['settled',settled]]){
      const byTank={}
      for(const g of list)(byTank[a.players[g.enemy].build.tank]??=[]).push(g)
      const classes=Object.fromEntries(Object.entries(byTank).map(([t,g])=>[t,summarize(g)]))
      const values=Object.values(classes)
      panels[key]={...summarize(list),classes,classMean:values.reduce((s,x)=>s+x.points,0)/values.length}
    }
    scorecard[name]={...panels,delta:interval(settled,original,4000,a.seed)}
  }
  return scorecard
}

if(import.meta.main){
  const [first,second,out='fairness-contrast']=process.argv.slice(2)
  if(!/^fairness[\w.-]*$/.test(out))throw Error('Invalid output name')
  const a=read(first),b=read(second),result=compare(a,b)
  console.table(Object.entries(result).map(([id,{native,settled,delta}])=>({id,
    native:native.points,settled:settled.points,delta:delta.mean,lo:delta.lo,hi:delta.hi,
    classes:native.classMean,settledClasses:settled.classMean})))
  save('runs/s7/'+out+'.json',{first,second,seed:a.seed,n:a.n,limit:a.limit,result})
}
