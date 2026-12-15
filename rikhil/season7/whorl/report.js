import {writeFileSync} from 'node:fs'
import {load} from './run.js'
import {paired} from './stats.js'
const summary={games:0,ticks:0}
for(const name of ['screen','fit','repeat','novel','stock','control','ablate']){
  const {rows,stats}=load(name)
  for(const [,games] of rows)for(const [,t] of games){
    summary.games++
    summary.ticks+=t
  }
  if(['screen','fit'].includes(name))continue
  const modes=[...new Set(rows.map(([q])=>q.mode))]
  const byMode=Object.fromEntries(modes.map(k=>[k,paired(rows.filter(([q])=>q.mode===k))]))
  summary[name]={overall:stats[0],byMode}
  if(name==='ablate')summary.feedback=paired(rows,2,1)
}
writeFileSync(new URL('./report.json',import.meta.url),JSON.stringify(summary,null,2)+'\n')
console.log(summary.games,summary.ticks)
