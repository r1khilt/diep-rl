import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {existsSync} from 'node:fs'
import {read,save,file} from '../../season6/common.js'
import {digest} from '../matched.js'
import {modes} from '../polar/bench.js'
import {sweep,allocation,player} from '../ballast/recipe.js'
import {Variable} from '../sirocco/extension.js'
import {panels as original} from '../windrose/recipe.js'
import {schedule,run,expandKnot} from '../gust/shard.js'
import {job,manifest,packet} from '../gust/data.js'
import {audit,extract} from '../gust/archive.js'

const {Plain0,Plain3,Plain6,Windrose}=sweep
const {Orbitals,Orrery,Equinox,Solstice,Facets,Intercept,Squall}=original.mirror.bench
const slow=(s,p,m=0)=>player(allocation(s,m),{},p)
export const small={Plain0,Plain3,Plain6,Windrose,Orbitals,Orrery}
const league={...sweep,Orbitals,Orrery,Equinox,Solstice,Low:slow(1,Orrery),High:slow(5,Equinox,1)}
const wide={...league,Facets,Squall,Intercept,LowOrbit:slow(2,Orbitals),WideOrbit:slow(3,Orbitals,2),Heavy:slow(0,Facets)}
const short=['center','open','half','burst']
const regular=[...short,'physics','short','jitter','uneven','sampled','loss']
const cases={
  knotcheck:{seed:1970100000,n:1,limit:360,bench:{Plain0,Windrose},conditions:['center','half','burst'],parts:1},
  knot:{seed:1970200000,n:5,limit:1050,bench:small,conditions:short,parts:1},
  knotlarge:{seed:1971000000,n:48,limit:1350,bench:league,conditions:regular,parts:24},
  knotwide:{seed:1972000000,n:128,limit:1500,bench:wide,conditions:Object.keys(modes),parts:64}
}
export const gear=[[5,0],[7,0],[5,1],[3,0]]
export const equip=(s,m=0)=>s===7&&m===0?Variable:slow(s,Variable,m)
export function config(stage,part=0){
  assert.ok(Object.hasOwn(cases,stage))
  const c=cases[stage]
  assert.ok(Number.isSafeInteger(part)&&part>=0&&part<c.parts)
  return {stage,part,adapter:'knot',pilot:equip(...gear[part%gear.length]),
    group:stage==='knotwide'?5:4,stride:112,view:'silent',exploreAnchor:true,...c}
}
export function validate(stage){
  const seen=new Set(),cells=new Map(),main=config(stage)
  for(let i=0;i<main.parts;i++){
    const c=config(stage,i)
    assert.equal(digest(c.bench),digest(main.bench))
    for(const task of schedule(c)){
      const id=task.enemy+'/'+task.condition
      const list=cells.get(id)??new Uint32Array(gear.length)
      const key=2*task.seed+task.seat
      assert.ok(!seen.has(key))
      list[i%gear.length]++
      seen.add(key)
      cells.set(id,list)
    }
  }
  assert.equal(cells.size,Object.keys(main.bench).length*main.conditions.length)
  if(main.parts>1)for(const row of cells.values())for(const n of row)assert.equal(n,2*main.n/gear.length)
  return {seats:seen.size,max:seen.size*main.group,parts:main.parts}
}
export function bundle(stage,id,start,n){
  assert.ok(n<=8)
  const spec=packet(stage,id,start,n,config),dest='runs/s7/plan'+id+'.json'
  const roster={pilots:gear.map(([s,m])=>equip(s,m)),bench:config(stage).bench}
  const common='runs/s7/gust-'+stage+'-roster.json'
  for(const f of [dest,'runs/s7/'+spec.pack,...spec.jobs.map(q=>'runs/s7/'+q.name+'.json')])
    assert.ok(!existsSync(file(f)),f)
  const write=(name,data)=>{
    if(existsSync(file(name)))assert.equal(digest(read(name)),digest(data))
    else save(name,data)
  }
  write(common,roster)
  for(const [i,{args}] of spec.jobs.entries()){
    const c=config(stage,start+i)
    const wire={...c,pilot:null,bench:null,slot:c.part%gear.length,hash:digest(c)}
    expandKnot(wire,roster)
    schedule(c)
    write(args,wire)
  }
  execFileSync(process.execPath,['season7/cloud/pack.js',spec.pack,'gust/shard',common,...spec.jobs.map(q=>q.args)],
    {stdio:'inherit',env:{...process.env,S7_STANDALONE:'1',S7_SKIP:''}})
  save(dest,spec)
}
export const path=(stage,variant='both')=>'season7/knot/'+stage+'-'+variant+'.json'
export function load(stage,variant='both'){
  return audit(stage,read(path(stage,variant)),variant,config)
}
if(import.meta.main){
  const [op,stage,first='0',number,id]=process.argv.slice(2)
  assert.ok(['show','pack','run','verify','export','audit'].includes(op))
  if(['export','audit'].includes(op)){
    const variant=first==='0'?'both':first
    if(op==='export')extract(stage,+(number??2),variant,config)
    const {counts,summary}=load(stage,variant)
    console.log(stage,variant,counts,summary)
  }else{
    const {parts}=config(stage),start=+first,count=number?+number:parts-start
    assert.ok(Number.isSafeInteger(start)&&Number.isSafeInteger(count)&&start>=0&&count>0&&start+count<=parts)
    console.log(stage,validate(stage))
    if(op==='pack')bundle(stage,+id,start,count)
    if(op==='run')for(let i=start;i<start+count;i++){
      const c=config(stage,i),{name,args}=job(stage,i)
      save(args,c)
      console.log(name,await run(c,'runs/s7/'+name+'.json').then(p=>p.usage))
    }
    if(op==='verify'||op==='run'&&!start&&count===parts){
      const m=manifest(stage,config)
      save('runs/s7/gust-'+stage+'-manifest.json',m)
      console.log(m.counts)
    }
  }
}
