import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {check} from '../polar/bench.js'
import {estimate} from '../polar/score.js'
import {panels,path,traps,timing,targets,Both,Reference} from './recipe.js'

export function conversion(a,b){
  const grid=Array.from({length:3},()=>[0,0,0])
  let changed=0,tickChanges=0
  for(const [i,g] of a.entries()){
    assert.deepEqual([g.seed,g.seat,g.condition,g.enemy],[b[i].seed,b[i].seat,b[i].condition,b[i].enemy])
    grid[b[i].result+1][g.result+1]++
    changed+=+(g.result!==b[i].result)
    tickChanges+=+(g.ticks!==b[i].ticks)
  }
  const unique=[...new Set(a.map(q=>q.seed))]
  return {grid,starts:unique.length,changed,tickChanges}
}
const strip=k=>k.replace(/V[0-9]+$/,'')
export function report(k,p){
  const c=panels[k],games=check(c,p)
  const result={hash:p.hash,weights:digest(Both),control:digest(Reference),usage:p.usage}
  const split=(r,list)=>list.includes(strip(r.enemy))
  function summary(a,b){
    const stats=rows=>{
      const {w,l,d,mean}=estimate(rows,null,true,c.seed,1)
      return {w,l,d,mean}
    }
    return {control:stats(b),candidate:stats(a),delta:estimate(a,b,true,c.seed),...conversion(a,b)}
  }
  const groups={all:()=>true,traps:g=>split(g,traps),timing:g=>split(g,timing),other:g=>!split(g,targets)}
  for(const [key,take] of Object.entries(groups)){
    const a=games.Orrery.filter(take),b=games.Reference.filter(take)
    if(!a.length)continue
    result[key]=summary(a,b)
  }
  if(k==='ablation'){
    // Testing a mixed controller only helps if each component still agrees
    // with the standalone correction on its own class.
    const mismatches=[]
    for(const [i,r] of games.Orrery.entries()){
      const primary=split(r,traps)?'Steady':'Finish'
      const other=primary==='Steady'?'Finish':'Steady'
      const {records:q}=p
      if(!q[primary][i].every((v,j)=>v===q.Orrery[i][j])||
         !q[other][i].every((v,j)=>v===q.Reference[i][j]))mismatches.push(i)
    }
    result.mismatches=mismatches
    for(const id of ['Finish','Steady'])result[id]=summary(games[id],games.Reference)
  }
  if(games.Equinox)result.pilot=summary(games.Orrery,games.Equinox)
  for(const key of ['tank','condition']){
    const field=result[key]={}
    for(const id of new Set(games.Orrery.map(g=>g[key]))){
      const select=g=>g[key]===id
      field[id]=summary(games.Orrery.filter(select),games.Reference.filter(select))
    }
  }
  return result
}
if(import.meta.main){
  for(const k of process.argv.slice(2)){
    assert.ok(Object.hasOwn(panels,k))
    const data=read(path(k)+'.json')
    const q=report(k,data)
    save('season7/orrery/'+k+'.json',data)
    console.log(k,q.all)
    if(q.mismatches)console.log('interactions',q.mismatches.length)
    for(const tag of ['traps','timing','other','pilot'])if(q[tag])
      console.log(tag,q[tag].delta,q[tag].grid)
  }
}
