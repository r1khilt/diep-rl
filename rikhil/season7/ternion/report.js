import {createHash} from 'node:crypto'
import {summary} from './stats.js'
import {plans} from './confirm.js'
import {load,save} from './setup.js'
export const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
export const ids=['Lumen','Bearing','Learned']
const comparisons=[['Lumen','Bearing'],['Lumen','Learned'],['Bearing','Learned']]
function details(rows){
  const analyze=(r,draws)=>summary(r,ids,comparisons,draws)
  const group=(k,draws=4000)=>Object.fromEntries([...new Set(rows.map(([t])=>t[k]))].map(v=>
    [v,analyze(rows.filter(([t])=>t[k]===v),draws)]))
  const choices={},first=[],decisions=[]
  for(const [,g] of rows){
    if(g[2][3]!==null)first.push(g[2][3])
    for(const code of g[2][4])choices[code]=(choices[code]??0)+1
    decisions.push(g[2][4].length)
  }
  return {overall:analyze(rows),activated:first.length,choices,
    switches:rows.reduce((n,[,g])=>n+g[2][4].filter((v,i,a)=>i&&v!==a[i-1]).length,0),
    byMode:group('mode'),byEnemy:group('enemy',0),bySeat:[0,1].map(i=>
      ids.map((_,j)=>[1,0,-1].map(v=>rows.filter(([t,g])=>t.seat===i&&g[j][0]===v).length)))}
}
export function report(){
  const ledger={games:0,ticks:0,stages:{},policy:hash(load('local'))},metrics={}
  for(const k of ['probe','screen','extra','train',...Object.keys(plans)]){
    const data=load(k)
    const games=k==='probe'?data.map(r=>r[1]):k==='train'?data.rows.flatMap(r=>r.results):data.flatMap(r=>r[1])
    const ticks=games.reduce((n,g)=>n+g[1],0)
    ledger.stages[k]={games:games.length,ticks,hash:hash(data)}
    ledger.games+=games.length;ledger.ticks+=ticks
    if(k in plans)metrics[k]=details(data)
  }
  metrics.combined=details(['counter','transfer','timing'].flatMap(load))
  return {ledger,metrics}
}
if(import.meta.main){
  const {ledger,metrics}=report()
  save('ledger',ledger);save('report',metrics)
  console.log(ledger.games,ledger.ticks,metrics.combined.overall)
}
