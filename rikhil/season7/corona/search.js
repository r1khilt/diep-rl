import {run,load,file,schedule,core,shift} from './games.js'
import {learning} from './panel.js'
import {controls,players as screen} from './screen.js'
import {rng} from '../../sim/engine.js'
import {save} from '../../season6/common.js'
import {digest} from '../matched.js'
import assert from 'node:assert/strict'
export const design={seed:1793710000,rounds:18,size:14}
const bounds={start:[20,86],risk:[0,6],margin:[2,24],leak:[.01,.98],horizon:[14,35],range:[390,840],press:[-.5,1.6],depth:[-2,2],cover:[-.4,2.4],slow:[-1.8,1.8],lateral:[-1.4,1],stick:[0,1.4],cross:[-.4,1.3],wall:[0,2],low:[-1.8,1.4]}
const pick=(list,r)=>list[Math.floor(r()*list.length)]
function mutate(a,b,r,sigma){
 const child={}
 for(const [k,[lo,hi]] of Object.entries(bounds)){
  const v=(r()<.24?b:a)[k]
  const n=r()<.32?v+(hi-lo)*sigma*(r()+r()+r()-1.5):v
  child[k]=+Math.max(lo,Math.min(hi,n)).toFixed(['start','horizon'].includes(k)?0:3)
 }
 return child
}
export function metrics(data){
 const slots=schedule(data.spec)
 return Object.entries(data.rows).map(([id,row])=>{
  const values=row.map(([v,t,x,y])=>(v===1?1:v===0?.22:0)+.09*(x-y)/250-.01*v*t/1500)
  const avg=fn=>{const a=values.filter((_,i)=>fn(slots[i]));return a.reduce((x,y)=>x+y,0)/a.length}
  return {id,all:avg(()=>true),heavy:avg(q=>['Heavy','Shell'].includes(q.enemy)),rapid:avg(q=>!['Heavy','Shell'].includes(q.enemy)),sparse:avg(q=>['half','sampled','far','near'].includes(q.condition))}
 })
}
export function select(rows,n){
 const chosen=new Set()
 for(const key of ['all','heavy','rapid','sparse','all','all','all','all']){
  if(chosen.size>=n)break
  const next=rows.filter(a=>!chosen.has(a)).sort((a,b)=>b[key]-a[key])[0]
  if(next)chosen.add(next)
 }
 return [...chosen]
}
export function search(replay=false){
 const r=rng(design.seed),summary=[]
 let elite=['Block','Shield','Cut','Hide','Late'].map(k=>({...screen[k].residual,start:Math.max(20,screen[k].residual.start)}))
 for(let g=0;g<design.rounds;g++){
  const players={...controls}
  const unique=new Set()
  while(unique.size<design.size){
   const i=unique.size
   const residual=elite[i]??mutate(pick(elite,r),pick(elite,r),r,g%4===0?.38:.17)
   const id=digest(residual)
   if(unique.has(id))continue
   players['A'+i]={residual}
   unique.add(id)
  }
  const conditions=[...core,pick(shift,r)]
  const name='round'+g
  const data=replay?load(name):run(name,{players,conditions,bench:learning,n:1,seed:design.seed+100*(g+1)})
  assert.deepEqual(data.spec.players,JSON.parse(JSON.stringify(players)))
  assert.deepEqual(data.spec.conditions,conditions)
  const ranking=metrics(data)
  const survivors=select(ranking.filter(a=>a.id.startsWith('A')),5)
  elite=survivors.map(a=>players[a.id].residual)
  summary.push(survivors)
  if(!replay)console.log('survivors',g,survivors.map(a=>a.id))
 }
 return summary
}
if(import.meta.main)save(file('search'),search())
