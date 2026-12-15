// Spatial diagnostics from completed games. Store projected trajectories
// and HP, and verify the filmed match against the frozen result.
import {read,save} from '../season6/common.js'
import {duel,options} from '../season6/duel.js'
import {opponents,hp} from './league.js'
import {types} from './builds.js'
export function film(roster,rows,picks){
  return picks.map(([a,b,mode,result])=>{
    const list=rows.filter(r=>r.id===a&&r.enemy===b&&r.m===mode).flatMap(r=>r.rows)
      .filter(r=>r.result===result).sort((u,v)=>u.ticks-v.ticks)
    if(!list.length)throw Error('No matching duel for '+[a,b,mode,result])
    const ref=list[Math.floor(list.length/2)]
    const policies=[a,b].map(n=>roster[n]??opponents[n])
    const {seed,condition,seat,ticks}=ref
    const game=duel({seed,condition,seat,policies,limit:ticks,stride:Math.max(1,Math.ceil(ticks/360))})
    if(game.ticks!==ticks||game.result!==result||game.hp.some((x,i)=>Math.abs(x-ref.hp[i])>1e-5))
      throw Error('Replay differs from archive')
    return {a,b,seed,condition,seat,ticks,result,trace:game.trace,side:options(seed,condition).side,
      hp:policies.map(hp),classes:policies.map(p=>types[p.build?.tank??14].name)}
  })
}
if(import.meta.main){
  const {players}=read('runs/s7/trial.json')
  const {rows}=read('runs/s7/trial-r.json')
  const {results}=read('runs/s7/baseline1.json')
  const picks=[['Orbit','Tempo','standard',1],['Prism','Orbit','arena',1],['Prism','Forge','standard',-1],['Orbit','Prism','lag',1],['Orbit','Arc','standard',0]]
  const clips=film(players,rows,picks)
  const summary=Object.entries(players).map(([name,w])=>{
    const panel=rows.filter(r=>r.id===name)
    const by=Object.fromEntries([...new Set(panel.map(r=>r.enemy))].map(enemy=>{
      const tests=panel.filter(r=>r.enemy===enemy)
      return [enemy,['w','l','d'].map(k=>tests.reduce((s,r)=>s+r[k],0))]
    }))
    return {name,tank:types[w.build.tank].name,stats:w.build.stats,by}
  })
  save('dashboard/s7-clips.json',{clips})
  save('dashboard/s7-trials.json',{summary,away:Object.fromEntries(Object.entries(results).map(([id,r])=>[id,{w:r.w,l:r.l,d:r.d,head:r.head}]))})
}
