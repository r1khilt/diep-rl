import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {file,save,read} from '../../season6/common.js'
import {digest} from '../matched.js'
import {Strand,actors} from '../strand/study.js'
import {actor} from '../spindrift/index.js'
import {trainingLines} from '../sundial/pressure.js'
import {schedule,run,verify} from '../gust/shard.js'
import {job,manifest,pack} from '../gust/data.js'
import {interval} from './index.js'

const {One,Two,Haven2,Vortex}=actors
const lines=Object.entries(trainingLines()).filter(([,w])=>w.build.tank===42)
const select=([k])=>[1,10,19,28,37,38].includes(+k.slice(4,6))
export const training={Vortex,Haven2,Strand,One,...Object.fromEntries(lines.filter(select)),
  Advance:actor({speed:3,close:.57,lead:.65}),Lateral:actor({speed:6,turn:.51,range:285})}
export const fresh={Two,...Object.fromEntries(lines.filter(v=>!select(v))),
  Follow:actor({speed:4,turn:-.24,lead:.45}),Far:actor({speed:2,range:480,close:.63}),
  Inside:actor({speed:5,close:.67,range:175,turn:.12})}
const fitting=new Set(Object.values(training).map(digest))
assert.equal(fitting.size,12)
assert.equal(Object.keys(fresh).length,12)
for(const p of Object.values(fresh))assert.ok(!fitting.has(digest(p)))
const regular=['center','arena','clean','open','physics']
const settings=[...regular,'half','sampled','near','short','jitter','loss','burst']
const stages={
  quasarsmoke:{seed:1792730000,n:1,bench:{Vortex,One},conditions:['center','jitter'],parts:1,limit:520,group:4},
  quasarsmall:{seed:1792730100,n:1,bench:{Vortex,One,Haven2,Strand},conditions:['center','arena','clean','half','jitter'],parts:2,limit:1500,group:6},
  quasar:{seed:1792731000,n:12,bench:training,conditions:settings,parts:4,limit:1500,group:5},
  quasarplus:{seed:1792740000,n:56,bench:training,conditions:settings,parts:16,limit:1500,group:5},
  quasarfast:{seed:1792750000,n:90,bench:training,conditions:regular,parts:12,limit:1500,group:5}
}
export function config(stage,part=0){
  assert.ok(Object.hasOwn(stages,stage))
  return {stage,part,adapter:'quasar',pilot:Strand,view:'silent',stride:interval,exploreAnchor:true,...stages[stage]}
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
    assert.equal(seats,n*Object.keys(bench).length*conditions.length*2)
    counts[stage]=seats*group
  }
  return counts
}
if(import.meta.main){
  const [op,stage,from='0',n,id]=process.argv.slice(2)
  const {parts}=config(stage),start=+from,count=n?+n:parts-start
  assert.ok(['show','pack','verify','run'].includes(op))
  assert.ok([start,count].every(Number.isSafeInteger)&&start>=0&&start+count<=parts&&count>0)
  console.log(validate())
  if(op==='pack')pack(stage,+id,start,count,config)
  if(op==='run')for(let i=start;i<start+count;i++){
    const c=config(stage,i),{name}=job(stage,i),dest='runs/s7/'+name+'.json'
    const done=existsSync(file(dest))&&read(dest).done
    const result=done?read(dest):await run(c,dest)
    console.log(name,verify(c,result))
  }
  if(op==='verify'||(op==='run'&&!start&&count===parts)){
    const m=manifest(stage,config)
    save('runs/s7/gust-'+stage+'-manifest.json',m)
    console.log(m.counts)
  }
}
