// Offline-only packaging. All inputs are explicit. This command cannot
// contact the provider or allocate a machine.
import {execFileSync} from 'node:child_process'
import {existsSync} from 'node:fs'
import assert from 'node:assert/strict'
import {file,save} from '../../season6/common.js'
import {packet} from './recipe.js'
import {schedule} from './shard.js'

export function recipe(stage,indices,number){
  assert.ok(['train','dev'].includes(stage))
  assert.ok(Number.isInteger(number)&&number>=10&&number<=999)
  assert.ok(indices.length>0&&indices.length<=4&&indices.length===new Set(indices).size)
  const timeout=2800
  const jobs=indices.map(part=>{
    const spec=packet(stage,part)
    assert.ok(schedule(spec).length>0)
    const name='sextant-'+stage+'-'+part
    return {name,entry:'sextant/shard',args:'runs/s7/'+name+'-in.json'}
  })
  const plan={pack:'cloud'+number,cpu:14,gib:8,timeout,parallel:jobs.length,queue_seconds:7200,
    max_usd:.75*jobs.length,project_max_usd:5000,jobs}
  return {plan,path:'runs/s7/plan'+number+'.json'}
}
if(import.meta.main){
  const [stage,list,num]=process.argv.slice(2)
  const parts=list.split(',').map(Number),{plan,path}=recipe(stage,parts,+num)
  assert.ok(!existsSync(file(path))&&!existsSync(file('runs/s7/'+plan.pack)))
  for(const [i,j] of plan.jobs.entries()){
    const full=file('runs/s7/'+j.name+'.json')
    assert.ok(!existsSync(full))
    save(j.args,packet(stage,parts[i]))
  }
  execFileSync(process.execPath,['season7/cloud/pack.js',plan.pack,'sextant/shard',...plan.jobs.map(j=>j.args)],
    {env:{...process.env,S7_STANDALONE:'1',S7_SKIP:''},stdio:'inherit'})
  save(path,plan)
  console.log('Offline plan ready',path,plan.jobs.length,'jobs')
}
