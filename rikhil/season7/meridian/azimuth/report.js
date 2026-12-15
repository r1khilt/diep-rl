import {createHash} from 'node:crypto'
import {save,load} from './bench.js'
import {panels} from './fields.js'
import {players} from './confirm.js'
import {summary} from './stats.js'
export const ids=Object.keys(players)
export const stages=['base','scout','move','gear','fast','refine','spring',...Object.keys(panels)]
export const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
export const comparisons=['Guard','Raw','Still','Linear'].flatMap(k=>[['Azimuth',k],['Four',k]]).map(([a,b])=>[b,a]).concat([['Azimuth','Four']])
export function details(data){
 const rows=data.map(([task,g])=>[task,ids.map(k=>g[k])])
 const analyze=(r,draws)=>summary(r,ids,comparisons,draws)
 const group=k=>Object.fromEntries([...new Set(rows.map(([t])=>t[k]))].map(v=>
   [v,analyze(rows.filter(([t])=>t[k]===v),0)]))
 return {overall:analyze(rows),byMode:group('mode'),byEnemy:group('enemy'),bySeat:[0,1].map(i=>
   Object.fromEntries(ids.map((id,j)=>[id,[1,0,-1].map(v=>rows.filter(([t,g])=>t.seat===i&&g[j][0]===v).length)])))}
}
export function report(){
 const ledger={games:0,ticks:0,stages:{}},metrics={}
 for(const k of stages){
   const data=load(k),games=data.flatMap(r=>Object.values(r[1]))
   const ticks=games.reduce((n,g)=>n+g[1],0)
   ledger.stages[k]={games:games.length,ticks,hash:hash(data)}
   ledger.games+=games.length;ledger.ticks+=ticks
   if(k in panels)metrics[k]=details(data)
 }
 return {metrics,ledger}
}
if(import.meta.main){
 const {metrics,ledger}=report()
 save('ledger',ledger);save('report',metrics)
 console.log(ledger.games,ledger.ticks)
 for(const k in metrics)console.log(k,metrics[k].overall.arms.Azimuth,metrics[k].overall.paired.AzimuthVsGuard)
}
