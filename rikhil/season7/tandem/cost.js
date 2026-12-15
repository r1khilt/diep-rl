import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {measure,streams} from '../polar/cost.js'
import {dataset,replaySpec} from './evaluate.js'
import {choose,prediction} from './index.js'
import {unpack} from './archive.js'

const rounded=(xs,q)=>xs.toSorted((a,b)=>a-b)[Math.floor(xs.length*q)]
export function time(c,p,rounds=5){
  const histories=p.records.filter(v=>v.at!==null).map(r=>unpack(r.history))
  const times=[],cpu=[],chosen=[]
  const {nets,margin,penalty}=c.players.Paired
  for(let k=-1;k<rounds;k++){
    const before=process.cpuUsage(),out=[]
    for(const frames of histories){
      const start=performance.now()
      out.push(choose(prediction(frames,nets),margin,penalty))
      if(k>=0)times.push((performance.now()-start)*1000)
    }
    const {user,system}=process.cpuUsage(before)
    if(k>=0)cpu.push((user+system)/histories.length)
    if(k===-1)chosen.push(...out)
    else assert.deepEqual(out,chosen)
  }
  const streamsUsed=streams(Object.keys(c.bench),1920800000,c.bench,c.pilot)
  const actor=id=>replaySpec(c,id).players[id]
  const main=measure(streamsUsed,{Pilot:c.pilot,Plain:actor('Plain'),Paired:actor('Paired')},rounds)
  return {main,choice:{units:'microseconds per decision',n:histories.length,rounds,
    changed:chosen.filter(Boolean).length,cpu,medianCPU:rounded(cpu,.5),
    medianWall:rounded(times,.5),p95:rounded(times,.95),p99:rounded(times,.99)}}
}
if(import.meta.main){
  const stage=process.argv[2]??'pilot',c=dataset('dev',stage),p=read('season7/tandem/dev.json')
  const packet=time(c,p)
  save('season7/tandem/'+stage+'-cost.json',packet)
  console.log(packet.main.frames,packet.main.results,packet.choice)
}
