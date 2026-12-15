import {execFileSync} from 'node:child_process'
import {existsSync} from 'node:fs'
import assert from 'node:assert/strict'
import {save,file} from '../../season6/common.js'
const inputs=['models/kestrel.json','models/oracle.json','models/windrose.json','season7/wild/first-wave.json',
  'season7/vtrace/cross.json','season7/crush/local.json','season7/recipes/elite.json',
  'season7/exploiters/snare.json','season7/citadel/local.json']
export function packResponses(id,kind='sextile',stage='main'){
  assert.ok(['sextile','auk'].includes(kind)&&['main','smoke'].includes(stage))
  const files=kind==='auk'?[...inputs,'models/haven2.json']:inputs
  assert.ok(Number.isInteger(id)&&id>=10&&id<=999)
  const pack='cloud'+id,name='wild7-'+kind+'-'+stage,path='runs/s7/plan'+id+'.json'
  for(const p of [path,'runs/s7/'+pack,'runs/s7/'+name+'.json'])
    assert.ok(!existsSync(file(p)),p)
  const plan={pack,cpu:14,gib:8,timeout:4300,queue_seconds:7200,parallel:1,
    jobs:[{name,entry:'wild/train',args:stage+' '+kind}],max_usd:1.05,project_max_usd:5000}
  execFileSync(process.execPath,['season7/cloud/pack.js',pack,'wild/train',...files],
    {stdio:'inherit',env:{...process.env,S7_STANDALONE:'1',S7_SKIP:''}})
  save(path,plan)
  return plan
}
if(import.meta.main)console.log(packResponses(Number(process.argv[2]),...process.argv.slice(3)))
