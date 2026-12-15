// Reuse an audited partial generation and finish the remaining rounds.
// Keep the input checkpoint separate from the returned full-size record.
import {execFileSync} from 'node:child_process'
import {existsSync} from 'node:fs'
import assert from 'node:assert/strict'
import {file,save} from '../../season6/common.js'
import {loadShard} from './checkpoint.js'
const assets=['models/kestrel.json','models/oracle.json','season7/vtrace/cross.json',
  'season7/crush/local.json','season7/recipes/elite.json','season7/exploiters/snare.json','season7/citadel/local.json']
export function plan(id,parts,load=loadShard){
  assert.ok(Number.isInteger(id)&&id>=10&&id<=999)
  assert.ok(parts.length>=1&&parts.length<=9&&new Set(parts).size===parts.length)
  const jobs=parts.map(i=>{
    assert.ok(Number.isInteger(i)&&i>=0&&i<196)
    const name='wild7-fleet-'+i
    const prefix='runs/s7/'+name+'-'
    const {partial,data,source=prefix+'partial.json'}=load(name,i)
    assert.ok(source.startsWith(prefix)&&/^(partial|recovered-[a-f0-9]{16})[.]json$/.test(source.slice(prefix.length)))
    assert.ok(partial&&data.name===name&&!data.done&&data.scale==='large')
    return {entry:'wild/train',name,args:i+' large '+source}
  })
  return {pack:'cloud'+id,cpu:14,gib:8,parallel:parts.length,queue_seconds:7200,timeout:4190,
    max_usd:Math.ceil(102*parts.length)/100,project_max_usd:5000,jobs}
}
if(import.meta.main){
  const [id,...parts]=process.argv.slice(2).map(Number)
  const p=plan(id,parts),out='runs/s7/plan'+id+'.json'
  for(const f of [out,'runs/s7/'+p.pack,...p.jobs.map(j=>'runs/s7/'+j.name+'.json')])
    assert.ok(!existsSync(file(f)),f)
  const sources=p.jobs.map(j=>j.args.split(' ').at(-1))
  execFileSync(process.execPath,['season7/cloud/pack.js',p.pack,'wild/train',...assets,...sources],
    {stdio:'inherit',env:{...process.env,S7_STANDALONE:'1',S7_SKIP:''}})
  save(out,p)
  console.log(out,p.jobs.map(j=>j.name))
}
