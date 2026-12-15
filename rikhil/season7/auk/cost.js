import {save,read} from '../../season6/common.js'
import {game,adapter,targets,file,baseline,schedule} from './games.js'
import {modes} from '../polar/bench.js'
import {options} from '../../season6/duel.js'
import assert from 'node:assert/strict'

export function cost(tag='',wrapper){
 const {config,rows,players}=read(file(tag+'fixed'))
 const starts=schedule(config),clips=[]
 const bucket=()=>({frames:0,Haven2:[],Auk:[]})
 const groups={all:bucket()}
 for(const [i,q] of starts.entries()){
  if(i%(2*config.n)>=2)continue
  const frames=[]
  const out=game(q,baseline,targets[q.enemy],1500,f=>{if(f?.alive)frames.push(f)})
  assert.deepEqual(out,rows.Haven2[i])
  clips.push({frames,mode:q.condition,side:options(q.seed,modes[q.condition].condition).side})
  groups.all.frames+=frames.length
  const cell=groups[q.condition]??=bucket()
  cell.frames+=frames.length
 }
 const keys=Object.keys(players)
 // Both controllers see the same sequences. Alternate order on each
 // pass. Only actor calls and the iteration overhead are timed.
 for(let i=0;i<9;i++){
   for(const k of keys){
    const elapsed=Object.fromEntries(Object.keys(groups).map(id=>[id,0]))
    for(const clip of clips){
      const prior=adapter(baseline,clip.side)
      const act=k==='Haven2'?prior:wrapper?wrapper(players.Auk,clip.side,prior):adapter({...baseline,auk:players.Auk},clip.side)
      const start=performance.now()
      for(const f of clip.frames)act(f)
      const ms=performance.now()-start
      elapsed.all+=ms
      elapsed[clip.mode]+=ms
    }
    if(i>=2)for(const [id,ms] of Object.entries(elapsed))groups[id][k].push(1000*ms/groups[id].frames)
   }
   keys.reverse()
 }
 for(const group of Object.values(groups)){
   group.median=Object.fromEntries(keys.map(k=>[k,group[k].toSorted((a,b)=>a-b)[3]]))
 }
 const {frames,median}=groups.all
 return {frames,median,groups,node:process.version,platform:process.arch}
}
if(import.meta.main){
 const tag=process.argv.includes('--merge')?'merge-':''; const data=cost(tag)
 console.log(data.median,data.frames);save(file(tag+'cost'),data)
}
