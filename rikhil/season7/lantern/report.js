import {writeFileSync} from 'node:fs'
import {load} from './run.js'
import {paired} from './stats.js'
function describe(rows,j=0,k=1){
  const grid=[[0,0,0],[0,0,0],[0,0,0]]
  let lock=0,bursts=0
  for(const [,games] of rows){
    const a=games[j],b=games[k]
    grid[1-a[0]][1-b[0]]++
    if(b[3].lock!==null)lock++
    if(b[3].bursts)bursts++
  }
  return {...paired(rows,j,k),grid,lock,bursts}
}
const summary={games:0,ticks:0}
for(const name of ['screen','repeat','fixed','control','ablate']){
  const {rows,players}=load(name)
  for(const [,games] of rows)for(const [,t] of games){
    summary.games++
    summary.ticks+=t
  }
  const modes=[...new Set(rows.map(([q])=>q.mode))]
  const byMode=Object.fromEntries(modes.map(k=>[k,describe(rows.filter(([q])=>q.mode===k))]))
  summary[name]={overall:players.slice(1).map((_,i)=>describe(rows,0,i+1)),byMode}
  if(name==='ablate'){
    summary.release=describe(rows,2,1)
    summary.damage=describe(rows,1,3)
  }
}
writeFileSync(new URL('./report.json',import.meta.url),JSON.stringify(summary,null,2)+'\n')
console.log(summary.games,summary.ticks)
