import {summary,delivery} from './stats.js'
import {load,save,lines} from './setup.js'
import {createHash} from 'node:crypto'
export const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
export const names=['probe','screen','history','qualify','cross','sprint','path','repeat','transfer','lighter','ablate','control']
export function analyze(stage,data){
  const {rows,arms}=data
  const ids=arms.map((_,i)=>i===0?'Pilot':'Option'+i)
  if(['repeat','transfer','lighter','control'].includes(stage))ids[1]='Cove'
  if(ids.length===3)ids[2]='Forecast'
  if(stage==='ablate')ids.splice(1,7,'Motion','FixedMotion','Aim','Coast','Combined','Forecast','FixedForecast')
  const pairs=ids.slice(1).map(id=>[ids[0],id])
  if(stage==='ablate')pairs.push(['FixedForecast','Forecast'],['FixedMotion','Motion'],['Coast','Aim'],['Motion','Combined'],['Aim','Combined'])
  const by=(fn,draws)=>{
    const grouped={}
    for(const row of rows)(grouped[fn(row[0])]??=[]).push(row)
    return Object.fromEntries(Object.entries(grouped).map(([k,v])=>[k,summary(v,ids,pairs,draws)]))
  }
  const overall=summary(rows,ids,pairs)
  if(!['repeat','transfer','lighter','ablate','control'].includes(stage))return {overall}
  return {overall,delivery:by(t=>delivery(t.mode)),enemy:by(t=>t.enemy),mode:by(t=>t.mode,0)}
}
export function report(){
  const ledger={stages:{},games:0,ticks:0,opponents:Object.fromEntries(Object.entries(lines).map(([k,v])=>[k,hash(v)])),
    configuration:hash(load('local'))}
  const metrics={}
  for(const name of names){
    const data=load(name)
    const games=name==='probe'?data.flatMap(([,g])=>g.map(q=>q[0])):
      name==='history'?data.flatMap(r=>r.rows.flatMap(q=>q[1])):data.rows.flatMap(q=>q[1])
    const ticks=games.reduce((n,g)=>n+g[1],0)
    ledger.stages[name]={games:games.length,ticks,digest:hash(data)}
    ledger.games+=games.length;ledger.ticks+=ticks
    if(name!=='probe'&&name!=='history')metrics[name]=analyze(name,data)
  }
  return {ledger,metrics}
}
if(import.meta.main){
  const {ledger,metrics}=report()
  save('ledger',ledger);save('report',metrics)
  console.log(ledger.games,ledger.ticks)
  for(const k of ['repeat','transfer','lighter','control'])console.log(k,metrics[k].overall.paired.CoveVsPilot)
}
