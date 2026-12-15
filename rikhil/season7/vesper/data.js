import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {file,read,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {roots,reserve,near} from '../rollout/data.js'
import {playable} from '../juno/playable.js'
import {schedule,verify,run} from '../gust/shard.js'
import {job,manifest,pack} from '../gust/data.js'
import {stride} from './index.js'

const roster=q=>Object.fromEntries(Object.values(q).map((v,i)=>['Foe'+(i+1),v]))
export const pilot=playable('JunoLinear',read)
export const train=roster(roots),hold=roster(reserve)
export const variations=roster(near(reserve,2008651000,6))
const pool={...roots,...near(roots,2008650000,5)}
const varied=roster(pool)
const hashes=[varied,hold,variations].flatMap(q=>Object.values(q).map(digest))
assert.equal(hashes.length,new Set(hashes).size)
const core=['clean','arena','burst','arenaEight','arenaLoss','near']
const full=[...core,'open','center','physics','jitter','uneven','loss','lag5','lag8','soloBurst','soloDrop']
export const stages={
  vespersmoke:{seed:2008600000,n:1,bench:train,conditions:['arenaLoss'],parts:1},
  vesperpilot:{seed:2008600500,n:2,bench:train,conditions:core,parts:1},
  vespercore:{seed:2008601000,n:8,bench:train,conditions:full,parts:4},
  vesperwide:{seed:2008603000,n:16,bench:varied,conditions:full,parts:16},
  vesperlong:{seed:2008615000,n:16,bench:varied,conditions:core,parts:12,limit:2250}
}
export function config(stage,part=0){
  assert.ok(Object.hasOwn(stages,stage))
  return {stage,part,adapter:'vesper',pilot,view:'silent',stride,exploreAnchor:false,
    limit:1500,group:11,fork:1,...stages[stage]}
}
export function validate(){
  const seen=new Set(),counts={}
  for(const stage of Object.keys(stages)){
    const {parts,n,bench,conditions,group}=config(stage)
    let seats=0
    for(let i=0;i<parts;i++)for(const q of schedule(config(stage,i))){
      const k=2*q.seed+q.seat
      assert.ok(!seen.has(k))
      seen.add(k)
      seats++
    }
    assert.equal(seats,n*2*Object.keys(bench).length*conditions.length)
    counts[stage]=seats*group
  }
  return counts
}
if(import.meta.main){
  const [op,stage,id]=process.argv.slice(2),{parts}=config(stage)
  assert.ok(['pack','run','verify','show'].includes(op))
  console.log(validate())
  if(op==='pack')pack(stage,+id,0,parts,config)
  if(op==='run')for(let i=0;i<parts;i++){
    const c=config(stage,i),{name}=job(stage,i),dest='runs/s7/'+name+'.json'
    const q=existsSync(file(dest))&&read(dest).done?read(dest):await run(c,dest)
    console.log(name,verify(c,q))
  }
  if(['run','verify'].includes(op)){
    const m=manifest(stage,config)
    save('runs/s7/gust-'+stage+'-manifest.json',m)
    console.log(m.counts)
  }
}
