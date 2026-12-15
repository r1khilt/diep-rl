import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync,spawnSync} from 'node:child_process'
import {randomBytes} from 'node:crypto'
import {readdirSync,rmSync,writeFileSync} from 'node:fs'
import {read,save} from '../season6/common.js'
import {example} from '../season7/cloud/example.js'

test('The local planner enforces batch limits, reservations and log counters without credentials',()=>{
  execFileSync('python3',['-B','season7/cloud/test_budget.py'],{stdio:'pipe'})
})
test('Only the requested recipe, the offline engine and its dependencies enter the example package',t=>{
  const id='test-'+randomBytes(6).toString('hex')
  const {name,plan,path}=example(id)
  const root='runs/s7/'+plan.pack,batch=name+'-plan.json',file='runs/s7/'+batch
  t.after(()=>{for(const x of [root,path,file])rmSync(x,{recursive:true,force:true})})
  assert.throws(()=>example('../file'))
  execFileSync(process.execPath,['season7/cloud/example.js',id])
  assert.deepEqual(read(file),plan)
  assert.deepEqual(readdirSync(root+'/runs/s7'),[name+'-in.json'])
  assert.ok(!readdirSync(root,{recursive:true}).some(k=>/(^|\/)([.]git|danny|population|blind|[.]env)(\/|$)/.test(k)))
  const check=(data,ok=false)=>{
    save(file,data)
    const r=spawnSync('python3',['-B','season7/cloud/launch.py',batch,'--check'],{encoding:'utf8',timeout:30000})
    if(ok)assert.equal(r.status,0,r.stderr)
    else assert.notEqual(r.status,0)
    assert.doesNotMatch(r.stdout+r.stderr,/Dedalus key/)
  }
  check(plan,true)
  const j=plan.jobs[0]
  check({...plan,jobs:[j,j]})
  check({...plan,max_usd:.0001})
  check({...plan,jobs:[{...j,args:'runs/s7/missing.json'}]})
  check({...plan,jobs:[{...j,args:'../file'}]})
  check({...plan,jobs:[{...j,args:'training; echo stop'}]})
  check({...plan,jobs:[{...j,name:'../outside'}]})
  writeFileSync(root+'/runs/s7/probe.json',JSON.stringify(['dsk-'+'a'.repeat(19)]))
  check(plan)
})
