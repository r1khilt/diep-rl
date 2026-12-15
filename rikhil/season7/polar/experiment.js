// One immutable panel per file. Local play and remote packaging share the
// same schedule. Packing never contacts the provider.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {existsSync} from 'node:fs'
import {file,read,save} from '../../season6/common.js'
import {plan,run,check} from './bench.js'
import {digest} from '../matched.js'
export function recipe(group,panels,key,id){
  assert.ok(['halyard','windrose','zephyr','gust','compass','gyre','ballast','tiller','sirocco','school','luff','skiff','yawl','sundial','veer','downbeat','refraction','overlook','gannet','foil','stride','tern','plover','kelp','shoal','monsoon','strand','towline'].includes(group))
  assert.match(key,/^[a-z]+$/)
  assert.ok(Object.hasOwn(panels,key))
  assert.ok(Number.isSafeInteger(id)&&id>=10&&id<=999)
  const spec=panels[key],tag=group+'-'+key
  const args='runs/s7/'+tag+'-in.json',dest='runs/s7/plan'+id+'.json'
  const total=plan(spec).length*Object.keys(spec.players).length
  const job={name:tag,entry:'polar/bench',args}
  const config={pack:'cloud'+id,cpu:14,gib:8,parallel:1,queue_seconds:7200,timeout:4200,
    max_usd:1.05,project_max_usd:5000,jobs:[job]}
  return {spec,tag,total,config,args,dest}
}
export async function experiment(group,panels,[op,...items]=process.argv.slice(2)){
  assert.ok(['pack','run','save','show'].includes(op))
  const start=op==='pack'?Number(items.shift()):100
  if(!items.length&&op==='show')items=Object.keys(panels)
  assert.ok(items.length>0)
  for(const [i,key] of items.entries()){
    const {spec,tag,total,config,args,dest}=recipe(group,panels,key,start+i)
    const out='runs/s7/'+tag+'.json'
    console.log(tag,total,digest(spec))
    if(op==='show')continue
    if(op==='pack'){
      for(const f of [out,dest,'runs/s7/'+config.pack])assert.ok(!existsSync(file(f)),f)
      save(args,spec)
      execFileSync(process.execPath,['season7/cloud/pack.js',config.pack,'polar/bench',args],
        {env:{...process.env,S7_STANDALONE:'1',S7_SKIP:''},stdio:'inherit'})
      save(dest,config)
      console.log('Prepared',dest)
    }else{
      if(op==='run')assert.ok(!existsSync(file(out)),'Use save to verify existing output')
      const data=op==='run'?await run(spec,out):read(out)
      check(spec,data)
      save('season7/'+group+'/'+key+'.json',data)
      console.log(tag,data.usage)
    }
  }
}
