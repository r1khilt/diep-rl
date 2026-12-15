import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {Hybrid,targets} from './recipe.js'
import {studies,compare} from './check.js'
import {check} from '../polar/bench.js'
import {estimate} from '../polar/score.js'
import {conversion} from '../orrery/report.js'
export const path=id=>'season7/trellis/'+id+'.json'
export function audit(packets){
  const summary={hash:digest(Hybrid),panels:{}}
  for(const [key,spec] of Object.entries(studies)){
    const q=packets[key]
    const records=check(spec,q)
    const panels=compare(key,q)
    const changes={}
    for(const [k,p] of Object.entries(panels)){
      const tally=Object.fromEntries(Object.keys(spec.bench).map(name=>[name,0]))
      for(const [i,g] of records[k].entries())
        if(q.records[k][i].some((v,j)=>v!==q.records.Keep[i][j]))tally[g.enemy]++
      assert.equal(Object.values(tally).reduce((a,b)=>a+b,0),p.off)
      changes[k]={...p.all,changedRows:p.off}
      if(key==='controls')changes[k].affected=Object.keys(tally).filter(name=>tally[name])
      if(key==='verify')changes[k].changedOpponents=p.changed
    }
    summary.panels[key]={hash:q.hash,usage:q.usage,changes}
    if(key==='confirm'){
      function sub(take){
        const a=records.Hybrid.filter(take),b=records.Keep.filter(take)
        const score=rows=>{
          const {mean,w,l,d}=estimate(rows,null,true,spec.seed,1)
          return {mean,w,l,d}
        }
        return {observed:score(a),prior:score(b),delta:estimate(a,b,true,spec.seed),...conversion(a,b)}
      }
      const fresh=['far','center','clean','open','arena','physics']
      const primary=g=>targets.includes(g.enemy.replace(/V[0-9]+$/,''))
      summary.primary=sub(primary)
      summary.extra=sub(g=>!primary(g))
      summary.newModes=sub(g=>fresh.includes(g.condition))
      summary.conditions=panels.Hybrid.conditions
      summary.classes=panels.Hybrid.classes
    }
  }
  return summary
}
if(import.meta.main){
  const writing=process.argv[2]==='export'
  const packets=Object.fromEntries(Object.keys(studies).map(k=>[k,read(writing?'runs/s7/trellis-'+k+'.json':path(k))]))
  const summary=audit(packets)
  if(writing){
    for(const [k,p] of Object.entries(packets))save(path(k),p)
    save(path('summary'),summary)
  }else assert.deepEqual(summary,read(path('summary')))
  console.log('Primary',summary.primary,'Other traps',summary.extra,'New conditions',summary.newModes)
}
