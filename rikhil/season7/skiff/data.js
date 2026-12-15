// Supervise each tactical branch on the full duel, with a shared first
// observation. Each build sees every opponent and transport condition.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {modes} from '../polar/bench.js'
import {schedule,run} from '../gust/shard.js'
import {job,manifest,pack} from '../gust/data.js'
import {audit,extract} from '../gust/archive.js'
import {Variable} from '../sirocco/extension.js'
import {bench,broader,Speed5,Move1} from './recipe.js'
import {allocation,player} from '../ballast/recipe.js'

const {School,Factory}=bench
export const builds=[Variable,Speed5,Move1,player(allocation(6),{},Variable)]
const small=['center','half','burst','physics']
const cases={
  skiffcheck:{seed:1981000000,n:1,limit:330,bench:{School,Factory},conditions:['center','burst'],parts:1},
  skiff:{seed:1981100000,n:12,limit:1200,bench,conditions:small,parts:4},
  skiffscale:{seed:1982000000,n:80,limit:1350,bench:broader,conditions:Object.keys(modes),parts:16}
}
export function config(stage,part=0){
  assert.ok(Object.hasOwn(cases,stage))
  const c=cases[stage]
  assert.ok(Number.isInteger(part)&&part>=0&&part<c.parts)
  return {stage,part,adapter:'skiff',pilot:builds[part%builds.length],
    group:5,stride:32,view:'silent',exploreAnchor:true,...c}
}
export function validate(stage){
  const main=config(stage),groups=new Map(),seen=new Set()
  for(let i=0;i<main.parts;i++){
    const c=config(stage,i),tasks=schedule(c)
    assert.equal(digest(c.bench),digest(main.bench))
    for(const {enemy,condition,seed,seat} of tasks){
      const id=2*seed+seat,cell=enemy+'/'+condition+'/'+seat
      assert.ok(!seen.has(id));seen.add(id)
      const record=groups.get(cell)??new Array(builds.length).fill(0)
      record[i%builds.length]++
      groups.set(cell,record)
    }
  }
  assert.equal(groups.size,2*Object.keys(main.bench).length*main.conditions.length)
  if(main.parts>1)for(const row of groups.values())for(const n of row)assert.equal(n,main.n/builds.length)
  return {seats:seen.size,max:seen.size*main.group,parts:main.parts}
}
export const path=(stage,model='both')=>'season7/skiff/'+stage+'-'+model+'.json'
export const load=(stage,model='both')=>audit(stage,read(path(stage,model)),model,config)
if(import.meta.main){
  const [op,stage,index='0',count,id]=process.argv.slice(2)
  assert.ok(['show','run','pack','verify','audit','export'].includes(op))
  if(op==='audit'||op==='export'){
    const model=index==='0'?'both':index
    if(op==='export')extract(stage,+(count??2),model,config)
    const {counts,summary}=load(stage,model)
    console.log(stage,model,counts,summary)
  }else{
    const start=+index,{parts}=config(stage),n=count===undefined?parts-start:+count
    assert.ok(Number.isInteger(start)&&start>=0&&Number.isInteger(n)&&n>0&&n+start<=parts)
    console.log(stage,validate(stage))
    if(op==='pack')pack(stage,+id,start,n,config)
    if(op==='run')for(let i=start;i<start+n;i++){
      const c=config(stage,i),{name,args}=job(stage,i)
      save(args,c)
      const p=await run(c,'runs/s7/'+name+'.json')
      console.log(name,p.usage)
    }
    if(op==='verify'||op==='run'&&start===0&&n===parts){
      const m=manifest(stage,config)
      save('runs/s7/gust-'+stage+'-manifest.json',m)
      console.log(m.counts)
    }
  }
}
