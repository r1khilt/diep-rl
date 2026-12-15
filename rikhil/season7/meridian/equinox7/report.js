import {createHash} from 'node:crypto'
import {save,load} from './bench.js'
import {panels} from './panels.js'
import {arms} from './confirm.js'
import {summary} from './stats.js'
export const ids=Object.keys(arms)
export const stages=['base','screen','gear','trace','boxscreen','cross','feeds','factory','clear','shell','wings',...Object.keys(panels)]
export const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
export const comparisons=ids.flatMap((k,i)=>ids.slice(i+1).map(u=>[k,u]))
export function details(data,bench){
 const rows=data.map(([task,g])=>[{...task,tank:bench[task.enemy].build.tank},ids.map(k=>g[k])])
 const analyze=(r,draws)=>summary(r,ids,comparisons,draws)
 const group=k=>Object.fromEntries([...new Set(rows.map(([t])=>t[k]))].map(v=>
   [v,analyze(rows.filter(([t])=>t[k]===v),0)]))
 return {overall:analyze(rows),byMode:group('mode'),byClass:group('tank'),bySeat:[0,1].map(i=>
   Object.fromEntries(ids.map((id,j)=>[id,[1,0,-1].map(v=>rows.filter(([t,g])=>t.seat===i&&g[j][0]===v).length)])))}
}
export function report(){
 const ledger={games:0,ticks:0,stages:{}},metrics={}
 for(const k of stages){
   const data=load(k),games=k==='trace'?data.map(r=>r[1]):data.flatMap(r=>Object.values(r[1]))
   const ticks=games.reduce((n,g)=>n+g[1],0)
   ledger.stages[k]={games:games.length,ticks,hash:hash(data)}
   ledger.games+=games.length;ledger.ticks+=ticks
   if(k in panels){
     const bench=panels[k][2]
     ledger.stages[k].opponents=hash(bench)
     metrics[k]=details(data,bench)
   }
 }
 return {metrics,ledger}
}
if(import.meta.main){
 const {metrics,ledger}=report()
 save('ledger',ledger);save('report',metrics)
 console.log(ledger.games,ledger.ticks)
 for(const k in metrics)console.log(k,Object.values(metrics[k].overall.arms).map(q=>q.wdl),metrics[k].overall.paired.Equinox7VsLinear.interval)
}
