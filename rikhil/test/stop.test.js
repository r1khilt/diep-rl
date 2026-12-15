import {test} from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {rmSync} from 'node:fs'
import {read,save,file} from '../season6/common.js'
test('Stopping between log intervals persists the scheduled checkpoint',()=>{
  const name='unit-stop-'+process.pid
  const config='runs/s7/'+name+'-in.json',output='runs/s7/'+name+'.json'
  const spec=read('season7/recipes/pioneer.json')
  try{
    save(config,{...spec,iterations:10,games:2,limit:45,keep:5})
    const r=spawnSync(process.execPath,['season7/train.js',name,config],{
      cwd:file('.'),env:{...process.env,S4_MAX_WORKERS:'1',S7_STOP_AT:'2',S7_ITERATIONS:'10'},encoding:'utf8'})
    assert.equal(r.status,0,r.stderr)
    const result=read(output)
    assert.equal(result.iter,2)
    assert.equal(result.archive.length,1)
    assert.equal(result.usage.jobs,4)
    assert.deepEqual(result.archive[0],result.model)
  }finally{
    for(const path of [config,output])rmSync(file(path),{force:true})
  }
})
