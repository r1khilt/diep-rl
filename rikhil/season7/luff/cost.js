// Keep the choice cost separate from pilot inference on the same streams.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {measure,streams} from '../polar/cost.js'
import {unpack} from '../tandem/archive.js'
import {prediction,choose} from '../tandem/index.js'
import {score} from '../tandem/evaluate.js'
import {values} from './tree.js'
import {dataset,deployed} from './evaluate.js'

const percentile=(a,p)=>a.toSorted((x,y)=>x-y)[Math.floor(p*a.length)]
export function time(stage,rounds=5){
  const c=dataset('dev',stage),p=read('season7/luff/dev.json')
  score(c,p)
  const opts=['Paired','Forest']
  const seq=p.records.filter(r=>r.at!==null).map(r=>unpack(r.history))
  const data=streams(Object.keys(c.bench),1950800000,c.bench,c.pilot)
  const main=measure(data,Object.fromEntries(['Pilot',...opts].map(k=>[k,deployed(c,k)])),rounds)
  const recorded={}
  for(const id of opts){
    const {nets,forest,margin,penalty}=c.players[id]
    const times=[],cpu=[]
    let first
    for(let t=-1;t<rounds;t++){
      const start=process.cpuUsage(),out=[]
      for(const h of seq){
        const before=performance.now()
        out.push(choose(nets?prediction(h,nets):values(forest,h),margin,penalty))
        if(t>=0)times.push((performance.now()-before)*1000)
      }
      const {user,system}=process.cpuUsage(start)
      if(t>=0){
        cpu.push((user+system)/seq.length)
        assert.deepEqual(out,first)
      }else first=out
    }
    recorded[id]={cpu,medianCPU:percentile(cpu,.5),medianWall:percentile(times,.5),
      p95:percentile(times,.95),p99:percentile(times,.99),changed:first.filter(Boolean).length}
  }
  return {main,choice:{units:'microseconds per decision',n:seq.length,rounds,recorded}}
}
if(import.meta.main){
  const stage=process.argv[2]??'pilot',packet=time(stage)
  save('season7/luff/'+stage+'-cost.json',packet)
  console.log(packet.main.frames,packet.main.results,packet.choice)
}
