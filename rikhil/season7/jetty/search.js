import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {pool} from '../lee/panel.js'
import {tally} from '../gauntlet/report.js'
const kit=file=>read('season7/'+file+'.json')
export const Squall=read('models/squall.json'),Beacon=read('models/beacon.json')
export const variants={
  Spacing:{}, Shield:{fall:115,care:1.5,press:10,intercept:.9},
  Swerve:{distance:340,slide:1.55,breakaway:.85,turn:32,press:85,hold:.25},
  Close:{distance:305,fall:60,press:105,slide:.6,protect:3.5,care:.7,danger:10},
  Drift:{distance:410,fall:45,press:115,turn:84,hold:.32,slide:.75,care:1},
  Rush:{distance:280,fall:125,press:130,turn:28,slide:1.2,intercept:1,drive:3.5},
  Stay:{distance:382,fall:74,press:0,slide:.4,hold:.1,protect:4.5,turn:85},
  Press:{distance:345,fall:55,press:110,intercept:1,care:.5,protect:4.5,drive:3}
}
const enemies={Squall,Beacon,Current:kit('current/local'),Flow:kit('undertow/flow')}
export function requests(n,seed,limit){
  return Object.entries(enemies).flatMap(([enemy,rival],i)=>
    Array.from({length:n*2},(_,j)=>({enemy,rival,seat:j%2,seed:seed+100*i+(j>>1),
      limit,map:['standard','open','arena'][(i+(j>>1))%3],mode:'clean'})))
}
export function rank(rows){
  return Object.entries(rows).map(([name,games])=>({name,...tally(games),
    gap:games.reduce((s,r)=>s+r.hp[0]-r.hp[1],0)/games.length})).sort((a,b)=>b.score-a.score||b.gap-a.gap)
}
if(import.meta.main)await pool(async(play,usage)=>{
  const players=Object.fromEntries(Object.entries(variants).map(([name,mirror])=>[name,{...Squall,jetty:{mirror}}]))
  const screen=await play({Squall,Beacon,...players},requests(3,1902000000,1050))
  const ranking=rank(screen)
  console.table(ranking)
  const top=ranking.filter(r=>players[r.name]).slice(0,3).map(r=>r.name)
  const finalists=Object.fromEntries(top.map(name=>[name,players[name]]))
  const check=await play({Beacon,...finalists},requests(7,1902010000,1500))
  const selected=rank(check)
  console.table(selected)
  const chosen=selected.find(r=>players[r.name]).name
  const records=table=>Object.fromEntries(Object.entries(table).map(([k,v])=>[k,v.map(r=>[r.result,r.ticks,...r.hp])]))
  const raw={screen:records(screen),check:records(check),chosen,mirror:variants[chosen],games:usage.jobs}
  assert.equal(raw.games,464)
  save('runs/s7/jetty-mirror.json',raw)
  console.log(usage,chosen)
})
