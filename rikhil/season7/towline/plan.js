import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {read,save,file} from '../../season6/common.js'
import {trainingLines} from '../sundial/pressure.js'
import {builds} from '../lagoon/build.js'
import {training,held,regular} from '../shoal/probe.js'
import {digest} from '../matched.js'
import {tasks,verify,run} from './tree.js'

const {Vortex,Two,One}=builds
const league=Object.entries(trainingLines()).filter(([,w])=>w.build.tank===52)
assert.ok(league.length>=5)
export const rivals={...training,...Object.fromEntries(league.slice(0,3))}
// A training league may keep the original parent unchanged. Quay and
// Line02GeneralistQuay are byte-identical in this epoch.
const known=new Set(Object.values(rivals).map(digest))
export const outside=Object.fromEntries([...Object.entries(held),...league.slice(3)]
  .filter(([,w])=>!known.has(digest(w))))
assert.ok(Object.keys(outside).length>=6)
const pilots={Vortex,Two,One},half=['half','near','far','sampled']
// Keep direct pressure and both lateral options. The initial screen favored
// the two escort responses over Split and Body. The pilot remains frozen.
const common={family:'towline',limit:1500,span:82,players:pilots,actions:[0,1,3,4,9,11]}
export const designs={
  smoke:{seed:1797100000,parts:1,n:1,players:{Vortex},bench:{School:training.School},
    conditions:['center','near'],actions:[0,3,4],limit:350},
  pilot:{seed:1797110000,parts:1,n:2,players:{Vortex,Two},bench:training,conditions:['open','center','near'],actions:[0,1,3,4,5,8]},
  small:{seed:1797120000,parts:2,n:6,bench:training,conditions:['center','open','physics']},
  newstarts:{seed:1797130000,parts:1,n:3,bench:training,conditions:['center','open','physics']},
  newactors:{seed:1797140000,parts:1,n:3,bench:{Pincer:held.Pincer,Formation:held.Formation,Citadel:held.Citadel},
    conditions:['clean','arena']},
  train:{seed:1797200000,parts:12,n:24,bench:rivals,conditions:regular},
  more:{seed:1797300000,parts:24,n:32,bench:rivals,conditions:[...regular,...half]},
  varied:{seed:1797400000,parts:12,n:24,bench:rivals,conditions:['burst','loss','uneven','short','jitter']},
  check:{seed:1797500000,parts:3,n:6,bench:rivals,conditions:regular},
  shift:{seed:1797600000,parts:4,n:6,bench:outside,conditions:regular}
}
export const tag=(stage,i)=>'breakwater-towline-'+stage+'-'+i
export const path=(stage,i)=>'runs/s7/'+tag(stage,i)+'.json'
export function config(stage,part){
  assert.ok(Object.hasOwn(designs,stage))
  const {players,bench,...settings}={...common,...designs[stage],stage,part}
  return {...settings,players,bench}
}
export function pack(stage,i,count,id){
  assert.ok([i,count,id].every(Number.isSafeInteger)&&id>=10&&id<=999&&count>=1&&count<=8)
  const name='cloud'+id,dest='runs/s7/plan'+id+'.json'
  for(const p of ['runs/s7/'+name,dest])assert.ok(!existsSync(file(p)),p)
  const jobs=[],roster='runs/s7/towline-'+stage+'-roster.json'
  const {players,bench}=config(stage,i),weights={players,bench}
  if(existsSync(file(roster)))assert.deepEqual(read(roster),weights)
  else save(roster,weights)
  for(let k=i;k<i+count;k++){
    const spec=config(stage,k)
    tasks(spec)
    assert.ok(!existsSync(file(path(stage,k))))
    const {players,bench,...header}=spec
    const name=tag(stage,k),args='runs/s7/'+name+'-in.json'
    const wire={...header,rosterHash:digest({players,bench})}
    if(existsSync(file(args)))assert.deepEqual(read(args),wire)
    else save(args,wire)
    jobs.push({name,entry:'breakwater/train',args})
  }
  execFileSync(process.execPath,['season7/cloud/pack.js',name,'breakwater/train',roster,...jobs.map(j=>j.args)],
    {env:{...process.env,S7_STANDALONE:'1',S7_SKIP:''},stdio:'inherit'})
  save(dest,{pack:name,cpu:14,gib:8,timeout:4350,parallel:count,queue_seconds:7200,
    max_usd:Math.ceil(1.04*count*100)/100,project_max_usd:5000,jobs})
}
if(import.meta.main){
  const [op,stage,first='0',number='1',id]=process.argv.slice(2)
  assert.ok(['run','verify','pack','show','archive'].includes(op))
  if(op==='pack')pack(stage,+first,+number,+id)
  else for(let i=+first;i<+first + +number;i++){
    const c=config(stage,i),where=path(stage,i)
    if(op==='show'){
      console.log(stage,i,tasks(c).length,'openings',tasks(c).length*c.actions.length**2,'maximum games')
      continue
    }
    const q=op==='run'?await run(c,where):read(where)
    console.log(stage,i,verify(c,q))
    if(op==='archive'){
      assert.ok(['smoke','pilot','small','newstarts','newactors'].includes(stage))
      save('season7/towline/'+stage+'-'+i+'.json',q)
    }
  }
}
