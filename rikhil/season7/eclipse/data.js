import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {read,save,file} from '../../season6/common.js'
import {digest} from '../matched.js'
import {schedule,run,verify} from '../gust/shard.js'
import {job,manifest,pack} from '../gust/data.js'
import {source} from '../cohort/archive.js'
import {playable} from '../helios/playable.js'
import {accelerate} from '../zenith/quick.js'
import {mutate} from '../cohort/mutate.js'
import {rng} from '../../sim/engine.js'
import {stride} from './index.js'

const lines=source(4).bank.lines
const families=[25,49,54].map(t=>lines.filter(q=>q.actor.build.tank===t))
assert.deepEqual(families.map(v=>v.length),[4,4,5])
const pilots=keys=>Object.fromEntries(keys.map(q=>['Line'+(lines.indexOf(q)+1),q.actor]))
export const pilot=accelerate(playable('HeliosPress',read))
export const develop=pilots(families.flatMap(v=>v.slice(0,2)))
export const hold=pilots(families.flatMap(v=>v.slice(2)))
const known=new Set([...Object.values(develop),...Object.values(hold)].map(digest))
function near(actors,seed,n){
  const draw=rng(seed),out={}
  for(const [id,w] of Object.entries(actors))for(let i=0;i<n;i++){
    // A rounded or clipped parameter update can reproduce its parent.
    for(let attempt=0;attempt<64;attempt++){
      const v=mutate(w,draw,.75+draw()),key=digest(v)
      if(!known.has(key)){
        known.add(key)
        out[id+'V'+i]=v
        break
      }
    }
    assert.ok(out[id+'V'+i])
  }
  return out
}
const varied={...develop,...near(develop,2009841000,3)}
export const transfer=near(hold,2009843000,3)
const hashes=[varied,hold,transfer].flatMap(set=>Object.values(set).map(digest))
assert.equal(hashes.length,new Set(hashes).size)
const regular=['arena','center','open','clean','physics']
const general=[...regular,'near','sampled','jitter','burst','uneven','loss']
export const stages={
  eclipsesmoke:{seed:2009800000,n:1,bench:develop,conditions:['arena'],parts:1,fork:1,limit:540},
  eclipsepilot:{seed:2009800500,n:2,bench:develop,conditions:['arena','clean','near','burst'],parts:1,fork:4},
  eclipsefirst:{seed:2009801000,n:6,bench:varied,conditions:general,parts:8,fork:1},
  eclipsestride:{seed:2009805000,n:21,bench:varied,conditions:general,parts:20,fork:6},
  eclipselong:{seed:2009815000,n:38,bench:varied,conditions:regular,parts:12,fork:11}
}
export function config(stage,part=0){
  assert.ok(Object.hasOwn(stages,stage))
  return {stage,part,adapter:'eclipse',pilot,view:'silent',stride,exploreAnchor:false,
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
