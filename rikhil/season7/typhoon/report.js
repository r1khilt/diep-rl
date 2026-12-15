import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {interval} from '../stats.js'
import {summarize} from '../league.js'
const local=read('runs/s7/typhoon-local.json')
const final=read('runs/s7/typhoon-final.json')
assert.deepEqual(read('season7/typhoon/sail.json'),final.group.Sail)
const summary={training:{jobs:local.usage.jobs,ticks:local.usage.ticks,history:local.history,best:local.best,diff:local.diff},
  seed:final.seed,n:final.n,tasks:final.tasks,by:{}}
for(const enemy of ['Sweep','Kestrel','Citadel']){
  const rows=id=>final.records[id].filter(g=>g.enemy===enemy)
  const a=rows('Gale'),b=rows('Sail')
  if(enemy!=='Citadel')assert.deepEqual(a,b)
  const delta=interval(b,a,4000,final.seed)
  summary.by[enemy]={Gale:summarize(a),Sail:summarize(b),delta}
  console.log(enemy,summary.by[enemy])
}
summary.outcomes=Object.fromEntries(Object.entries(final.records).map(([id,rows])=>[id,rows.map(r=>r.result)]))
summary.delta=interval(final.records.Sail,final.records.Gale,4000,final.seed)
save('season7/typhoon/outcomes.json',summary)
