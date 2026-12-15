// Generate large recipes from the published opponent bank, including
// independent starts and the three different starting pilots.
import {read,save} from '../../season6/common.js'
import {interval} from '../stats.js'
import {summarize} from '../league.js'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
const base=read('season7/recipes/oracle.json')
const variants={a:['S11',400000000],b:['Talon',410000000],c:['S00o',420000000],
  q:['S11',430000000],qt:['Talon',440000000],qc:['S00o',450000000]}
const q={gamma:.986,damage:.25,timeUnit:40,mc:.32,threshold:.035,temperature:.17,sweeps:3,epochs:3,cutoffs:[.03,.35]}
export function recipe(id){
  const [start,seed]=variants[id]
  const td=id.startsWith('q'),large=id==='b'
  return {...base,seed,base:base.actors[start],rounds:large?5:4,starts:large?9000:5600,
    stride:start==='Talon'?32:44,trials:large?5:4,capacity:large?80000:40000,validate:large?800:400,
    ...(td?{q}:{}),seconds:td?3450:3340}
}
const stem=id=>'runs/s7/oracle-'+id
function evaluate(id){
  const input=recipe(id),b=read(stem(id)+'-check.json'),a=read(b.file)
  const td=id.startsWith('q')
  assert.deepEqual(read(b.config),input)
  assert.equal(a.seed,input.seed)
  assert.equal(a.history.length,a.archive.length)
  const interrupted=a.progress.stage!=='complete'
  if(interrupted)assert.equal(a.progress.round,a.history.length+1)
  assert.deepEqual([b.repeat,b.limit,b.seed],[8,1500,td?480000000:478100000])
  const methods={},modes=[...new Set(input.modes)],rivals=Object.keys(input.actors)
  const candidates=Object.keys(b.games)
  for(const key of ['base','paired',...(td?['td','imitate']:[])])assert.ok(candidates.includes(key))
  assert.ok(candidates.includes(b.selected))
  for(const [name,rows] of Object.entries(b.games)){
    let k=0
    for(let repeat=0;repeat<b.repeat;repeat++)for(const condition of modes)for(const enemy of rivals)for(const seat of [0,1]){
      const r=rows[k]
      assert.deepEqual([r.condition,r.enemy,r.seat,r.seed],[condition,enemy,seat,b.seed+(k>>1)])
      k++
    }
    assert.equal(rows.length,k)
    const stats=summarize(rows)
    for(const key of Object.keys(stats))assert.equal(stats[key],b.metrics[name][key])
    methods[name]={...stats,delta:interval(rows,b.games.base,4000,b.seed),
      vsPaired:interval(rows,b.games.paired,4000,b.seed),records:rows.map(g=>g.result)}
  }
  assert.equal(b.usage.jobs,candidates.length*2*b.repeat*modes.length*rivals.length)
  if(id==='a')assert.deepEqual(a.model,read('models/maple.json'))
  return {pilot:variants[id][0],seed:input.seed,interrupted,usage:a.usage,rounds:a.history.length,progress:a.progress,
    test:b.usage,evalSeed:b.seed,selected:b.selected,methods}
}
if(import.meta.main){
  const mode=process.argv[2]
  if(mode==='prepare')for(const id of Object.keys(variants)){
    const file=stem(id)+'-recipe.json'
    save(file,recipe(id))
    console.log('node season7/oracle/train.js oracle-'+id,file)
    console.log('node season7/oracle/evaluate.js oracle-'+id+'-check',stem(id)+'.json',file,id.startsWith('q')?480000000:478100000,8,1500)
  }else if(mode==='report'){
    const reports={}
    for(const id of Object.keys(variants)){
      if(!existsSync(stem(id)+'-check.json'))continue
      const r=reports[id]=evaluate(id)
      console.log(id,r.usage.jobs,r.rounds,r.progress.stage,r.selected,
        Object.entries(r.methods).map(([key,m])=>key+' '+(m.points*100).toFixed(2)).join(' '))
    }
    save('season7/oracle/league.json',{modes:[...new Set(base.modes)],rivals:Object.keys(base.actors),repeat:8,limit:1500,reports})
  }else throw Error('Use prepare or report')
}
