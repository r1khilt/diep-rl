import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {read,save,file} from '../../season6/common.js'
import {digest} from '../matched.js'
import {Windrose,panels} from '../windrose/recipe.js'
import {checkConfig,audit,search} from './league.js'
import {families} from './genome.js'
const {Orrery,Equinox,Orbitals,Solstice,Facets,Intercept,Squall,Aurora,Sextant}=panels.mirror.bench
export const bench={Windrose,Orrery,Orbitals,Solstice,Equinox}
export const hold={Facets,Intercept,Squall,Aurora,Sextant}
export const conditions={
  regular:['center','open','arena','physics','clean'],
  half:['half','sampled','near','far'],
  gaps:['jitter','burst','short','uneven','loss']
}
export const stages={
  smoke:{seed:1760000000,count:6,first:2,deep:3,keep:3,population:5,generations:2,limit:240},
  pilot:{seed:1760200000,count:6,first:4,deep:8,keep:4,population:9,generations:4,limit:760},
  train:{seed:1761000000,count:18,first:8,deep:20,keep:6,population:22,generations:30,limit:1080},
  scale:{seed:1763000000,count:24,first:10,deep:24,keep:7,population:24,generations:40,limit:1350}
}
export function config(stage,i){
  assert.ok(Object.hasOwn(stages,stage))
  const {seed,count,...rest}=stages[stage]
  assert.ok(Number.isSafeInteger(i)&&i>=0&&i<count)
  const kind=families[Math.floor(i/2)%3]
  return {family:'gyre',kind,dynamic:!!(i%2),seed:seed+10000*i,conditions:conditions[kind],bench,...rest}
}
export const tag=(stage,i)=>'breakwater-gyre-'+stage+'-'+i
export function prepare(stage,i,shared=false){
  const c=config(stage,i),name=tag(stage,i),args='runs/s7/'+name+'-in.json'
  checkConfig(c)
  const wire=shared?{...c,bench:null,rosterHash:digest(c.bench)}:c
  if(existsSync(file(args)))assert.deepEqual(read(args),wire)
  else save(args,wire)
  return {name,entry:'breakwater/train',args}
}
export function batch(stage,id,i,count){
  assert.ok([id,i,count].every(Number.isSafeInteger)&&id>=10&&id<=999&&count>0&&count<=9)
  const pack='cloud'+id,path='runs/s7/plan'+id+'.json'
  for(const dest of [path,'runs/s7/'+pack])assert.ok(!existsSync(file(dest)),dest)
  const roster='runs/s7/gyre-league.json'
  if(existsSync(file(roster)))assert.deepEqual(read(roster),bench)
  else save(roster,bench)
  const jobs=Array.from({length:count},(_,j)=>prepare(stage,j+i,true))
  for(const {name} of jobs)assert.ok(!existsSync(file('runs/s7/'+name+'.json')))
  execFileSync(process.execPath,['season7/cloud/pack.js',pack,'breakwater/train',roster,...jobs.map(q=>q.args)],
    {env:{...process.env,S7_STANDALONE:'1',S7_SKIP:''},stdio:'inherit'})
  const plan={pack,cpu:14,gib:8,timeout:4350,parallel:count,queue_seconds:7200,
    max_usd:Math.ceil(1.04*count*100)/100,project_max_usd:5000,jobs}
  save(path,plan)
  return plan
}
if(import.meta.main){
  const [op,stage,s='0',n='1',id]=process.argv.slice(2)
  const count=+n,start=+s
  assert.ok(Number.isSafeInteger(count)&&count>0&&count<=stages[stage].count)
  if(op==='pack')batch(stage,+id,start,count)
  else for(let i=start;i<start+count;i++){
    const c=config(stage,i),name=tag(stage,i),path='runs/s7/'+name+'.json'
    console.log(name,c.kind,c.dynamic,checkConfig(c),digest(c))
    if(op==='show')continue
    if(op==='prepare'){prepare(stage,i);continue}
    assert.ok(['save','run','check'].includes(op))
    const q=op==='run'?await search(c,path):read(path)
    const state=audit(c,q)
    console.log(q.usage,state.points,state.control)
    if(op==='save')save('season7/gyre/'+stage+'-'+i+'.json',q)
  }
}
