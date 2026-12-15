import {controls,pool,plan} from './pool.js'
import {load} from './select.js'
export const tests={
  Negative:{seed:1363000000,n:2,limit:750,conditions:['standard','open','lag','burst'],enemies:Object.keys(controls)},
  Half:{seed:1363100000,n:4,limit:1100,conditions:['stride','double'],enemies:['Quay','Pincer','Scaled']},
  Factory:{seed:1363200000,n:3,limit:1100,conditions:['standard','open','lag','burst'],enemies:['Quay','Pincer','Scaled']}
}
export function summarize(jobs,rows){
  if(jobs.length!==rows.length)throw Error('Incomplete command control')
  const q={games:rows.length,ticks:0,calls:0,changed:0,different:0}
  for(const [i,[t,calls,changed]] of rows.entries()){
    if(![t,calls,changed].every(Number.isInteger)||calls<1||calls>t||t>jobs[i].limit||changed<0||changed>calls)
      throw Error('Bad control count')
    q.ticks+=t;q.calls+=calls;q.changed+=changed;q.different+=Number(changed>0)
  }
  return q
}
if(import.meta.main){
  const keel=load('params'),panels={}
  await pool(async play=>{
    for(const [key,settings] of Object.entries(tests)){
      const jobs=plan(settings)
      for(const parent of key==='Factory'?['base','combined','agreement']:['base','combined']){
        const records=await play(keel,jobs,parent),summary=summarize(jobs,records)
        panels[key+'-'+parent]={summary,records}
        console.error(key,parent,summary)
      }
    }
  })
  console.log(JSON.stringify(panels))
}
