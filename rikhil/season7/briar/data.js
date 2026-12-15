import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {file,read,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {Strand,field} from '../strand/study.js'
import {schedule,run,verify} from '../gust/shard.js'
import {job,manifest,pack} from '../gust/data.js'
import {rivals} from '../gust/recipe.js'
import {stride} from './index.js'

export const types=['TriTrapper','AutoTrapper','Trapper','Overtrapper']
export const classic=Object.fromEntries(types.map(k=>[k,field[k]]))
export const core={TriTrapper:field.TriTrapper,AutoTrapper:field.AutoTrapper}
export const train=rivals(types,2007780000,4)
export const novel=rivals(types,2007782000,5)
const checks=new Set([...Object.values(classic),...Object.values(train),...Object.values(novel)].map(digest))
assert.equal(checks.size,40)
const standard=['center','clean','arena','open','physics']
const feeds=[...standard,'half','sampled','near','jitter','burst','loss','uneven']
const stages={
  briarsmoke:{seed:2007700000,n:1,bench:core,conditions:['center','near'],parts:1,limit:540,group:3},
  briarpilot:{seed:2007700200,n:2,bench:classic,conditions:['center','arena','near','jitter'],parts:1,limit:1500,group:7},
  briar:{seed:2007710000,n:10,bench:train,conditions:feeds,parts:4,limit:1500,group:5},
  briarwide:{seed:2007720000,n:40,bench:train,conditions:feeds,parts:16,limit:1500,group:5},
  briarfull:{seed:2007730000,n:52,bench:train,conditions:standard,parts:8,limit:1500,group:5}
}
export function config(stage,part=0){
  assert.ok(Object.hasOwn(stages,stage))
  return {stage,part,adapter:'briar',pilot:Strand,view:'silent',stride,exploreAnchor:true,...stages[stage]}
}
export function validate(){
  const seen=new Set(),counts={}
  for(const stage of Object.keys(stages)){
    const {parts,n,bench,conditions,group}=config(stage)
    let seats=0
    for(let i=0;i<parts;i++)for(const task of schedule(config(stage,i))){
      const id=task.seed*2+task.seat
      assert.ok(!seen.has(id))
      seen.add(id)
      seats++
    }
    assert.equal(seats,2*n*conditions.length*Object.keys(bench).length)
    counts[stage]=seats*group
  }
  return counts
}
if(import.meta.main){
  const [op,stage,id]=process.argv.slice(2)
  const {parts}=config(stage)
  assert.ok(['show','pack','verify','run'].includes(op))
  console.log(validate())
  if(op==='pack')pack(stage,+id,0,parts,config)
  if(op==='run')for(let i=0;i<parts;i++){
    const c=config(stage,i),{name}=job(stage,i),dest='runs/s7/'+name+'.json'
    const p=existsSync(file(dest))&&read(dest).done?read(dest):await run(c,dest)
    console.log(name,verify(c,p))
  }
  if(['run','verify'].includes(op)){
    const m=manifest(stage,config)
    save('runs/s7/gust-'+stage+'-manifest.json',m)
    console.log(m.counts)
  }
}
