import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {mkdtempSync,rmSync,writeFileSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {gunzipSync} from 'node:zlib'
import {deserialize} from 'node:v8'

test('Atlas checkpoint reproduces uninterrupted league training after freezing opponents',t=>{
  const dir=mkdtempSync(join(tmpdir(),'atlas-check-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const config=join(dir,'recipe.json')
  const recipe={common:{keep:3,compact:true},bank:{first:{build:{tank:42,stats:[5,7,7,7,7,0,0,0]},pilot:{}}},
    variants:[{start:'first',actors:['Factory','Spread'],version:2,hidden:8,stride:5,seed:1450000000,
      iterations:14,games:4,limit:40,self:.5,hard:.8,epochs:2,modes:['standard','open']}]}
  writeFileSync(config,JSON.stringify(recipe))
  function invoke(name,overrides={},error){
    const {status,stderr}=spawnSync(process.execPath,['season7/atlas/resume.js',name,config,'0'],{
      cwd:new URL('../',import.meta.url),encoding:'utf8',env:{...process.env,S7_DIR:dir,S4_WORKERS:'2',S4_MAX_WORKERS:'2',
        S7_RESUME:'0',S7_EXPORT_ONLY:'0',S7_STOP_AT:'14',S7_ITERATIONS:'14',S7_SECONDS:'0',S7_CHECKPOINT:'5',...overrides}})
    if(error){assert.notEqual(status,0);assert.match(stderr,error)}
    else assert.equal(status,0,stderr)
  }
  const load=name=>deserialize(gunzipSync(readFileSync(join(dir,name+'.state.gz'))))
  const comparable=({ms,usage,...rest})=>({...rest,jobs:usage.jobs,ticks:usage.ticks})
  invoke('whole')
  invoke('split',{S7_STOP_AT:'11'})
  const paused=load('split')
  assert.equal(paused.iter,11)
  assert.equal(paused.archive.length,2)
  assert.equal(paused.frozen.length,1)
  assert.ok(paused.adam.t>0&&paused.adam.m.some(Boolean)&&paused.adam.v.some(Boolean))
  assert.ok(paused.difficulty.some(x=>x!==.5))
  invoke('split',{},/already exists/)
  invoke('split',{S7_RESUME:'1',S7_ITERATIONS:'15'},/provenance mismatch/)
  writeFileSync(config,JSON.stringify(recipe)+' ')
  invoke('split',{S7_RESUME:'1'},/provenance mismatch/)
  writeFileSync(config,JSON.stringify(recipe))
  invoke('split',{S7_RESUME:'1'})
  const split=load('split')
  assert.equal(split.usage.jobs,56)
  assert.deepEqual(comparable(split),comparable(load('whole')))
  const summary=name=>comparable(JSON.parse(readFileSync(join(dir,name+'.json'))))
  assert.deepEqual(summary('split'),summary('whole'))
  const file=join(dir,'split.json')
  rmSync(file)
  invoke('split',{S7_RESUME:'1',S7_EXPORT_ONLY:'1'})
  assert.deepEqual(summary('split'),summary('whole'))
  assert.deepEqual(load('split'),split)
  t.diagnostic('Checkpoint bytes '+readFileSync(join(dir,'split.state.gz')).length+' ticks '+split.usage.ticks+' samples '+split.samples)
})
