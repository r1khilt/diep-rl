// Roll out a single different decision, then restore the same pilot.
// These are exclusively opponents from the evolving training checkpoint.
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {file,read,save} from '../../season6/common.js'
import {rng} from '../../sim/engine.js'
import {digest} from '../matched.js'
import {build} from '../builds.js'
import {Strand} from '../strand/study.js'
import {schedule,run,verify} from '../gust/shard.js'
import {job,manifest,pack} from '../gust/data.js'
import {source} from '../cohort/archive.js'
import {mutate} from '../cohort/mutate.js'
import {stride} from '../briar/index.js'

const snare=source(4).bank.lines.filter(w=>w.actor.build.tank===44)
assert.equal(snare.length,5)
const subset=lines=>Object.fromEntries(lines.map(({id,actor})=>[id,actor]))
export const roots=subset(snare.slice(0,3)),reserve=subset(snare.slice(3))
export function near(family,seed,n,stats){
  const result={},draw=rng(seed)
  for(const [id,base] of Object.entries(family))for(let j=0;j<n;j++){
    const w=mutate(base,draw,.75+draw())
    if(stats)w.build=build(44,stats[j%stats.length].slice())
    result[id+'V'+j]=w
  }
  return result
}
const train={...roots,...near(roots,2007770000,3)}
export const other=near(reserve,2007771000,5)
export const heavy=near(reserve,2007772000,5,[
  [0,7,7,7,2,6,4,0],[0,7,7,7,3,3,5,1],[0,7,7,7,4,3,4,1],
  [0,7,7,7,1,5,4,2],[0,7,7,7,0,5,7,0]
])
const all=[train,reserve,other,heavy].flatMap(q=>Object.values(q).map(digest))
assert.equal(all.length,new Set(all).size)
const regular=['center','clean','open','physics','arena']
const feeds=[...regular,'near','sampled','jitter','burst','uneven','loss']
const stages={
  rollpilot:{seed:2007740000,n:3,bench:roots,conditions:['arena','clean','near','burst'],parts:1,fork:6},
  rollfirst:{seed:2007741000,n:12,bench:train,conditions:feeds,parts:8,fork:1},
  rollhard:{seed:2007744000,n:36,bench:train,conditions:feeds,parts:20,fork:7},
  rolllate:{seed:2007750000,n:60,bench:train,conditions:regular,parts:12,fork:12}
}
export function config(stage,part=0){
  assert.ok(Object.hasOwn(stages,stage))
  return {stage,part,adapter:'briar',pilot:Strand,view:'silent',stride,exploreAnchor:false,
    limit:1500,group:11,...stages[stage]}
}
export function validate(){
  const seen=new Set(),counts={}
  for(const stage of Object.keys(stages)){
    const {parts,n,bench,conditions,group}=config(stage)
    let seats=0
    for(let i=0;i<parts;i++)for(const t of schedule(config(stage,i))){
      const key=t.seed*2+t.seat
      assert.ok(!seen.has(key))
      seen.add(key)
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
