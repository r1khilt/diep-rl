import assert from 'node:assert/strict'
import {save} from '../../season6/common.js'
import {options} from '../../season6/duel.js'
import {modes} from '../polar/bench.js'
import {create} from './index.js'
import {load,file,game,schedule} from './games.js'
export function timing(){
 const data=load('fresh'),{players,bench,n}=data.spec
 const slots=schedule(data.spec),clips=[]
 for(const [i,q] of slots.entries()){
  if(i%(2*n)>1)continue
  const frames=[]
  const g=game(q,players.Vortex,bench[q.enemy],f=>{if(f?.alive)frames.push(f)})
  assert.deepEqual(g,data.rows.Vortex[i])
  clips.push({frames,side:options(q.seed,modes[q.condition].condition).side})
 }
 const frames=clips.reduce((s,c)=>s+c.frames.length,0)
 const keys=['Vortex','Spindrift'],times={Vortex:[],Spindrift:[]}
 for(let i=0;i<7;i++){
  for(const id of keys){
   let sum=0
   for(const clip of clips){
    const a=create(players[id],clip.side),start=performance.now()
    for(const f of clip.frames)a(f)
    sum+=performance.now()-start
   }
   if(i>=2)times[id].push(sum*1000/frames)
  }
  keys.reverse()
 }
 return {frames,times,median:Object.fromEntries(keys.map(k=>[k,times[k].toSorted((a,b)=>a-b)[2]]))}
}
if(import.meta.main){
 const data=timing()
 console.log(data);save(file('timing'),data)
}
