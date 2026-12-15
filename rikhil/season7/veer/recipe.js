import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {read,save,file} from '../../season6/common.js'
import {digest} from '../matched.js'
import {Gyre,Static,gear} from '../gyre/cross.js'
import {conditions} from '../gyre/recipe.js'
import {Variable} from '../sirocco/extension.js'
import {Windrose} from '../windrose/recipe.js'
import {families} from './policy.js'
import {validate,audit,search} from './search.js'

export const bench={Windrose,Variable,Gyre,Static,
  Steel:gear(Variable,0),Heavy:gear(Windrose,2),Shell:gear(Variable,4),Move:gear(Gyre,6,1)}
export const roster={pilot:Gyre,bench}
export const stages={
  smoke:{seed:2020000000,repeats:1,directions:2,iterations:2,starts:1,limit:240},
  pilot:{seed:2020050000,repeats:1,directions:4,iterations:9,starts:2,limit:720},
  train:{seed:2020100000,repeats:4,directions:12,iterations:90,starts:3,limit:1120},
  scale:{seed:2021000000,repeats:6,directions:16,iterations:124,starts:3,limit:1300}
}
export function config(stage,i){
  assert.ok(Object.hasOwn(stages,stage))
  const {seed,repeats,...base}=stages[stage]
  assert.ok(Number.isInteger(i)&&i>=0&&i<repeats*families.length)
  return {family:'veer',seed:seed+Math.floor(i/families.length)*10000,model:families[i%families.length],
    conditions:conditions.regular,sigma:.125,rate:.044,...base,...roster}
}
export const tag=(stage,i)=>'breakwater-veer-'+stage+'-'+i
export const path=(stage,i)=>'season7/veer/'+stage+'-'+i+'.json'
export const load=(stage,i)=>audit(config(stage,i),read(path(stage,i)))
export function pack(stage,start,count,id){
  assert.ok([start,count,id].every(Number.isSafeInteger)&&count>0&&count<=9&&id>=10&&id<=999)
  const name='cloud'+id,plan='runs/s7/plan'+id+'.json'
  for(const f of [plan,'runs/s7/'+name])assert.ok(!existsSync(file(f)))
  const shared='runs/s7/veer-league.json'
  if(existsSync(file(shared)))assert.deepEqual(read(shared),roster)
  else save(shared,roster)
  const jobs=Array.from({length:count},(_,j)=>{
    const i=start+j,c=config(stage,i),name=tag(stage,i),args='runs/s7/'+name+'-in.json'
    validate(c)
    assert.ok(!existsSync(file('runs/s7/'+name+'.json')))
    const {pilot,bench,...recipe}=c
    const wire={...recipe,rosterHash:digest({pilot,bench})}
    if(existsSync(file(args)))assert.deepEqual(read(args),wire)
    else save(args,wire)
    return {name,entry:'breakwater/train',args}
  })
  execFileSync(process.execPath,['season7/cloud/pack.js',name,'breakwater/train',shared,...jobs.map(j=>j.args)],
    {env:{...process.env,S7_STANDALONE:'1',S7_SKIP:''},stdio:'inherit'})
  save(plan,{pack:name,cpu:14,gib:8,parallel:count,queue_seconds:7200,timeout:4350,
    max_usd:Math.ceil(count*1.04*100)/100,project_max_usd:5000,jobs})
}
if(import.meta.main){
  const [op,stage,s='0',n='1',id]=process.argv.slice(2)
  assert.ok(['show','run','save','pack','verify'].includes(op))
  const start=+s,count=+n
  if(op==='pack')pack(stage,start,count,+id)
  else for(let i=start;i<start+count;i++){
    const c=config(stage,i),raw='runs/s7/'+tag(stage,i)+'.json'
    console.log(stage,i,c.model,validate(c),digest(c))
    if(op==='show')continue
    const q=op==='run'?await search(c,raw):read(op==='verify'?path(stage,i):raw)
    const gene=audit(c,q)
    console.log(q.usage,digest(gene))
    if(op==='run'||op==='save')save(path(stage,i),q)
  }
}
