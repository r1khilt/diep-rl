import assert from 'node:assert/strict'
import {read,save,file} from '../../season6/common.js'
import {digest} from '../matched.js'
import {Windrose,panels} from '../windrose/recipe.js'
import {sweep} from '../ballast/recipe.js'
import {modes} from '../polar/bench.js'
import {run,verify,schedule} from './collect.js'
import {names} from './index.js'
import {existsSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
const get=k=>read('season7/'+k+'.json')
const {prismarc,...Plain}=Windrose
export const router={warm:72,experts:{
  Plain,Orbit:prismarc.experts.Orbit,Current:get('current/local'),Flip:get('adapt/flip'),
  Duelist:get('duelist/local'),Flow:get('undertow/flow'),Still:get('breakwater/safe-still')
}}
const {Orrery,Equinox,Solstice,Sextant,Facets,Squall,Orbitals,Aurora,Intercept}=panels.mirror.bench
const {Plain0,Plain3,Plain6}=sweep
export const training={Windrose,Orrery,Orbitals,Solstice,Equinox,Plain0,Plain3,Plain6}
export const test={Facets,Intercept,Squall,Aurora,Sextant}
export const stages={
  smoke:{seed:1920010000,bench:{Windrose,Plain3},conditions:['center','burst'],n:1,limit:240,parts:1},
  pilot:{seed:1920100000,bench:{Windrose,Orrery,Orbitals,Plain3},
    conditions:['center','physics','open','half','near','burst','jitter','loss'],n:4,limit:1000,parts:1},
  dev:{seed:1920200000,bench:{Windrose,Orrery,Orbitals,Plain3},
    conditions:['center','physics','open','half','near','burst','jitter','loss'],n:4,limit:1000,parts:1},
  transfer:{seed:1920300000,bench:test,
    conditions:['arena','short','half','clean','near','burst','jitter','loss'],n:5,limit:1200,parts:1},
  train:{seed:1921000000,bench:training,conditions:Object.keys(modes),n:64,limit:1350,parts:16},
  scale:{seed:1923000000,bench:training,conditions:Object.keys(modes),n:144,limit:1500,parts:48}
}
export function config(stage,i=0){
  assert.ok(Object.hasOwn(stages,stage))
  const c={family:'tandem',stage,pilot:Windrose,router,part:i,...stages[stage]}
  assert.ok(Number.isInteger(i)&&i>=0&&i<c.parts)
  return c
}
export const tag=(stage,i)=>'breakwater-tandem-'+stage+'-'+i
export function pack(stage,id,first,n){
  assert.ok(['smoke','pilot','train','scale'].includes(stage))
  assert.ok(Number.isInteger(id)&&id>=10&&id<=999&&Number.isInteger(n)&&n>=1&&n<=9)
  const pack='cloud'+id,out='runs/s7/plan'+id+'.json'
  for(const p of [out,'runs/s7/'+pack])assert.ok(!existsSync(file(p)),p)
  const tmp=config(stage,first)
  const roster={bench:tmp.bench,pilot:tmp.pilot,router:tmp.router}
  const bundle='runs/s7/tandem-'+stage+'-roster.json'
  if(existsSync(file(bundle)))assert.deepEqual(read(bundle),roster)
  else save(bundle,roster)
  const jobs=Array.from({length:n},(_,j)=>{
    const i=j+first,c=config(stage,i),name=tag(stage,i),args='runs/s7/'+name+'-in.json'
    schedule(c)
    const {bench,pilot,router,...rest}=c
    const wire={...rest,hash:digest(c)}
    if(existsSync(file(args)))assert.deepEqual(read(args),wire)
    else save(args,wire)
    assert.ok(!existsSync(file('runs/s7/'+name+'.json')))
    return {name,args,entry:'breakwater/train'}
  })
  execFileSync(process.execPath,['season7/cloud/pack.js',pack,'breakwater/train',bundle,...jobs.map(q=>q.args)],
    {stdio:'inherit',env:{...process.env,S7_STANDALONE:'1',S7_SKIP:''}})
  save(out,{pack,cpu:14,gib:8,timeout:4400,parallel:n,queue_seconds:7200,
    max_usd:Math.ceil(1.05*n*100)/100,project_max_usd:5000,jobs})
}
if(import.meta.main){
  const [op,stage,first='0',count='1',id]=process.argv.slice(2)
  assert.ok(['show','run','check','pack'].includes(op))
  if(op==='pack')pack(stage,+id,+first,+count)
  else for(let i=+first;i<+first+(+count);i++){
    const c=config(stage,i),path='runs/s7/'+tag(stage,i)+'.json'
    const total=schedule(c).length*names.length
    console.log(tag(stage,i),total,digest(c))
    if(op==='show')continue
    const p=op==='run'?await run(c,path):read(path)
    console.log(verify(c,p))
  }
}
