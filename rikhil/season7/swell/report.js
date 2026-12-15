import {read,save} from '../../season6/common.js'
import {compact,expand} from '../ripple/report.js'
import {transitions} from '../duelist/diagnose.js'

// Analyze camera profiles separately. Keep each start's two seats paired.
export function analyze(data,id='Ribbon'){
  const records=Object.fromEntries(Object.keys(data.games).map(name=>[name,expand(data,name)]))
  const reports={}
  for(const condition of new Set(data.tasks.map(q=>q.condition))){
    const choose=name=>records[name].filter(g=>g.condition===condition)
    const score=rows=>[1,-1,0].map(v=>rows.filter(q=>q.result===v).length)
    const candidates={}
    for(const name of Object.keys(records)){
      const rows=choose(name)
      const by=Object.fromEntries([...new Set(rows.map(g=>g.enemy))].map(k=>[k,score(rows.filter(g=>g.enemy===k))]))
      candidates[name]={score:score(rows),by}
      if(name!==id)candidates[name].comparison=transitions(choose(id),rows,data.tasks[0].seed)
    }
    reports[condition]=candidates
  }
  return reports
}
if(import.meta.main){
  const [name='swell-confirm',id='Ribbon']=process.argv.slice(2)
  if(!/^swell[\w.-]*$/.test(name))throw Error('Bad Swell report')
  const raw=read('runs/s7/'+name+'.json')
  const out={...compact(raw),limit:raw.limit??1500,settle:raw.settle}
  console.log(JSON.stringify(analyze(out,id),null,2))
  save('runs/s7/'+name+'-compact.json',out)
}
