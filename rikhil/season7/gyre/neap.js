// Restart mirror self-play with the deployed speed-five pilot, its current
// rivals and an archive of recent best responses in the same build.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {existsSync} from 'node:fs'
import {file,read,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {Vortex} from '../gannet/recipe.js'
import {Rapid5,Stout} from '../sundial/speed.js'
import {Haven2} from '../sirocco/recipe.js'
import {prototypes} from '../estuary/field.js'
import {selected} from './cross.js'
import {finalists} from './selection.js'
import {Windrose} from '../windrose/recipe.js'
import {conditions} from './recipe.js'
import {search,audit,checkConfig,contestant} from './league.js'

const {Armor,Mobile}=prototypes
export const bench={Windrose,Vortex,Rapid5,Haven2,Stout,Armor,Mobile}
const {Fixed2,Dynamic2,Stripped2}=finalists('train','regular')
assert.deepEqual(Dynamic2,selected.gene)
export const stages={
  neapcheck:{seed:1765000000,count:2,first:2,deep:3,keep:3,population:5,generations:2,limit:360},
  neap:{seed:1765100000,count:16,first:10,deep:22,keep:6,population:20,generations:30,limit:1250}
}
export function config(stage,i){
  assert.ok(Object.hasOwn(stages,stage))
  const {seed,count,...settings}=stages[stage]
  assert.ok(Number.isSafeInteger(i)&&i>=0&&i<count)
  const dynamic=!!(i%2)
  const preload=dynamic?[Dynamic2,Fixed2,Stripped2]:[Fixed2,Stripped2]
  return {family:'gyre',kind:'regular',loadout:'Vortex',dynamic,seed:seed+10000*i,
    bench,conditions:conditions.regular,preload,...settings}
}
export const name=(stage,i)=>'breakwater-gyre-'+stage+'-'+i
export const raw=(stage,i)=>'runs/s7/'+name(stage,i)+'.json'
export const path=(stage,i)=>'season7/gyre/'+stage+'-'+i+'.json'
export function verify(stage,i,q){
  const c=config(stage,i)
  assert.deepEqual(contestant(c,Dynamic2),Vortex)
  return audit(c,q)
}
export function pack(stage,start,count,id){
  assert.ok([start,count,id].every(Number.isSafeInteger)&&count>=1&&count<=8&&id>=10&&id<=999)
  const folder='cloud'+id,plan='runs/s7/plan'+id+'.json'
  assert.ok(!existsSync(file(plan))&&!existsSync(file('runs/s7/'+folder)))
  const store=(key,value)=>{
    if(existsSync(file(key)))assert.deepEqual(read(key),value)
    else save(key,value)
  }
  const roster='runs/s7/neap-league.json'
  store(roster,bench)
  const jobs=Array.from({length:count},(_,j)=>{
    const i=j+start,c=config(stage,i),args='runs/s7/'+name(stage,i)+'-in.json'
    checkConfig(c)
    assert.ok(!existsSync(file(raw(stage,i))))
    store(args,{...c,bench:null,rosterHash:digest(bench)})
    return {name:name(stage,i),args,entry:'breakwater/train'}
  })
  execFileSync(process.execPath,['season7/cloud/pack.js',folder,'breakwater/train',roster,...jobs.map(j=>j.args)],
    {env:{...process.env,S7_STANDALONE:'1',S7_SKIP:''},stdio:'inherit'})
  save(plan,{pack:folder,cpu:14,gib:8,timeout:4350,parallel:count,queue_seconds:7200,
    max_usd:1.04*count,project_max_usd:5000,jobs})
}
if(import.meta.main){
  const [op,stage,first='0',size='1',id]=process.argv.slice(2)
  const start=+first,count=+size
  assert.ok(Object.hasOwn(stages,stage)&&Number.isSafeInteger(count)&&count>=1&&count<=stages[stage].count)
  if(op==='pack')pack(stage,start,count,+id)
  else for(let i=start;i<start+count;i++){
    const c=config(stage,i)
    console.log(name(stage,i),c.dynamic?'residual':'static',checkConfig(c),digest(c))
    if(op==='show')continue
    assert.ok(['run','save','verify'].includes(op))
    const q=op==='run'?await search(c,raw(stage,i)):read(op==='save'?raw(stage,i):path(stage,i))
    const best=verify(stage,i,q)
    console.log(q.usage,'elite',digest(best.elite[0]))
    if(op!=='verify')save(path(stage,i),q)
  }
}
