import {read,save} from '../../season6/common.js'
import {options} from '../../season6/duel.js'
import {modes} from '../polar/bench.js'
import {createAgent} from '../../season4/agents.js'
import {file,game,schedule,specs} from './run.js'
import {pilots} from './field.js'
import {council,gate} from './index.js'
import assert from 'node:assert/strict'
const quant=(a,p)=>a.toSorted((x,y)=>x-y)[Math.floor(a.length*p)]
export function cost(){
 const model=read(file('local')),{staticId}=read(file('selection'))
 const {config,rows}=read(file('fresh')),slots=schedule(config)
 const clips=[]
 for(const [i,q] of slots.entries()){
  if(i%24>1)continue
  const frames=[]
  const res=game(q,specs.fresh[0][q.enemy],0,f=>{if(f?.alive)frames.push(f)})
  assert.deepEqual(res.g,rows[i].g[0])
  clips.push({frames,side:options(q.seed,modes[q.condition].condition).side})
 }
 const count=clips.reduce((s,q)=>s+q.frames.length,0)
 const make={
  Haven2:side=>createAgent(pilots[0],side),
  Council:side=>council(pilots,side,createAgent,model),
  Static:side=>council(pilots,side,createAgent,staticId)
 }
 const results={}
 for(const key of Object.keys(make))results[key]={passes:[],decisions:[]}
 for(let i=0;i<7;i++){
  const keys=Object.keys(make)
  if(i%2)keys.reverse()
  for(const key of keys){
   let elapsed=0
   for(const {frames,side} of clips){
    const play=make[key](side),start=performance.now()
    let done=false
    for(const f of frames){
     if(!done&&f.tick>=gate){
      const at=performance.now()
      play(f)
      const time=performance.now()-at
      if(i>=2)results[key].decisions.push(1000*time)
      done=true
     }else play(f)
    }
    elapsed+=performance.now()-start
   }
   if(i>=2)results[key].passes.push(elapsed*1000/count)
  }
 }
 for(const q of Object.values(results)){
  q.median=quant(q.passes,.5);q.p95Gate=quant(q.decisions,.95)
 }
 return {frames:count,clips:clips.length,results}
}
if(import.meta.main){
 const data=cost()
 save(file('cost'),data)
 for(const [k,q] of Object.entries(data.results))console.log(k,data.frames,q.median,q.p95Gate)
}
