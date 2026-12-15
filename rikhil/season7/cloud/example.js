// Produce a tiny single-VM PPO job using only tracked recipes and local code.
import {execFileSync} from 'node:child_process'
import {existsSync} from 'node:fs'
import {read,save} from '../../season6/common.js'

export function example(id){
  if(!/^[a-z0-9-]{1,32}$/.test(id))throw Error('Expected a short run ID')
  const name='example-'+id,pack='cloud-'+name,path='runs/s7/'+name+'-in.json'
  const source=read('season7/recipes/pioneer.json')
  const recipe={...source,seed:1160000000,limit:300,iterations:3,games:16,keep:1}
  const plan={pack,cpu:4,gib:4,timeout:300,queue_seconds:120,parallel:1,max_usd:.10,project_max_usd:1,
    jobs:[{name,entry:'train',args:path}]}
  return {name,path,recipe,plan}
}
if(import.meta.main){
  const {name,path,recipe,plan}=example(process.argv[2]??'one')
  const file='runs/s7/'+name+'-plan.json'
  for(const k of [path,file,'runs/s7/'+name+'.json','runs/s7/'+plan.pack])if(existsSync(k))
    throw Error('Use a new example name')
  save(path,recipe)
  execFileSync(process.execPath,['season7/cloud/pack.js',plan.pack,'train',path],{stdio:'inherit'})
  save(file,plan)
  console.log('Offline check: python3 -B season7/cloud/launch.py '+name+'-plan.json --check')
}
