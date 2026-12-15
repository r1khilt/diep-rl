import {createHash} from 'node:crypto'
import {report} from './stats.js'
import {load,save,design} from './run.js'
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
export function tally(stages){
  const ledger={games:0,ticks:0,stages:{}},metrics={}
  for(const stage of stages){
    const data=load(stage)
    const tanks=stage==='league'?Object.fromEntries(Object.entries(load('lines')).map(([k,v])=>[k,v.tank])):
      Object.fromEntries(Object.entries(design(stage)[3]).map(([k,w])=>[k,w.build.tank]))
    const games=data.rows.flatMap(r=>r[1])
    const ticks=games.reduce((n,g)=>n+g[1],0)
    ledger.games+=games.length
    ledger.ticks+=ticks
    ledger.stages[stage]={games:games.length,ticks,digest:hash(data)}
    metrics[stage]=report(data,tanks)
  }
  return {ledger,metrics}
}
if(import.meta.main){
  const stages=process.argv.slice(2)
  const {ledger,metrics}=tally(stages)
  save('ledger',ledger);save('report',metrics)
  console.log(ledger)
  for(const k of stages)console.log(k,metrics[k].all.arms)
}
