import {play} from './games.js'
import {spread,gate} from './open.js'
import {file,modes} from './pick.js'
import {validate} from './fit.js'
import {save,read} from '../../season6/common.js'
import assert from 'node:assert/strict'

export function armsOf({players,ranking,selected}){
 const arms=[selected.kitehawk]
 const add=p=>{
  const key=JSON.stringify(p)
  if(!arms.some(v=>JSON.stringify(v)===key))arms.push(p)
 }
 const best=fn=>ranking.map(q=>players[q.id].kitehawk).find(k=>k&&fn(k))
 add(best(k=>k.escape))
 add(best(k=>k.squad))
 add(gate.osprey)
 for(const q of ranking)if(players[q.id].kitehawk)add(players[q.id].kitehawk)
 return arms.slice(0,6)
}
export async function train(name='branch',n=96,time=28,seed=1672000000,custom){
 const selection=read(file('pick'))
 const arms=custom??armsOf(selection)
 const build=selection.selected.build
 const hp=138+20*build.stats[6]
 const players=Object.fromEntries(arms.map((arm,force)=>[force,{build,kitehawk:{route:{arms,time,force}}}]))
 const jobs=[],rows=[]
 let next=seed
 for(const condition of modes)for(const enemy of Object.keys(spread))for(let j=0;j<n;j++,next++){
  for(const seat of [0,1]){
   const key={seed:next,condition,seat,enemy}
   rows.push({...key,hp,games:[]})
   for(let actor=0;actor<arms.length;actor++)jobs.push({...key,actor})
  }
 }
 const usage=await play(players,spread,1200,jobs,(g,i,u)=>{
   const row=rows[Math.floor(i/arms.length)]
   if(row.games.length)assert.deepEqual(row.x,g.sample??null)
   else row.x=g.sample??null
   row.games[jobs[i].actor]=[g.result,g.ticks,...g.hp]
   if(u.jobs%600===0)console.log(u)
 })
 save(file(name+'-rows'),{arms,time,build,rows,usage})
 const {fixed,out,changed,model}=validate(rows)
 const policy={build,kitehawk:{route:{time,arms,model}}}
 const constant={build,kitehawk:{route:{time,arms,force:fixed.indexOf(Math.max(...fixed))}}}
 console.log({fixed,out,changed,usage})
 save(file(name),{fixed,out,changed,usage,policy,constant})
}
if(import.meta.main)await train()
