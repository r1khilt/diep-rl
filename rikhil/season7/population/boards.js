import assert from 'node:assert/strict'
import {isDeepStrictEqual} from 'node:util'
import {read,save} from '../../season6/common.js'
import {opponents,pairs} from '../league.js'
import {validate,once} from './freeze.js'
import {hash} from './population.js'

export function decode(scores,bank,{modes,n,seed}){
  const opponents=Object.keys(bank)
  assert.equal(scores.length,opponents.length*modes.length*2*n)
  return scores.map((result,i)=>{
    assert.ok([-1,0,1].includes(result))
    const j=Math.floor(i/(2*n)),m=Math.floor(j/opponents.length)
    return {result,seat:i%2,seed:seed+10000*m+Math.floor(i/2)%n,
      enemy:opponents[j%opponents.length],condition:modes[m]}
  })
}
export function stats(rows){
  const w=rows.filter(r=>r.result>0).length,l=rows.filter(r=>r.result<0).length
  const games=rows.length,d=games-w-l
  return {w,l,d,games,score:(w+d*.5)/games}
}

export const resolve=x=>typeof x==='string'?opponents[x]:x
export function requests(player,bank,{modes,n,seed}){
  return modes.flatMap((mode,i)=>Object.values(bank).flatMap(p=>pairs(player,resolve(p),seed+10000*i,n,mode,1500)))
}
export function pack(games,bank,schedule){
  const {seed,n,modes}=schedule
  const width=Object.keys(bank).length
  assert.equal(games.length,width*n*modes.length*2)
  return games.map(({seed:s,seat,condition,result},i)=>{
    const m=Math.floor(i/(2*n*width))
    assert.equal(s,seed+10000*m+Math.floor(i/2)%n)
    assert.equal(seat,i%2)
    assert.equal(condition,modes[m])
    assert.ok([-1,0,1].includes(result))
    return result
  })
}
// The original day-14 comparison is immutable. Its published compact rows
// can be reused only when the exact players, opponents and schedule match.
export const key=m=>hash([m.historical,m.schedule.historical,m.players.Tempo,m.players.Pulse,m.players.Tidal])
export function historicalCache(m){
  const s=m.schedule.historical,bank=m.historical
  const scores={}
  for(const [name,run] of Object.entries({Tempo:'day14-compare',Pulse:'crest',Tidal:'day14-tidal-compare'})){
    const input=read('runs/s7/'+run+'-in.json')
    const {Tempo,...other}=input.bench
    assert.ok(isDeepStrictEqual(input.players[name],m.players[name])&&isDeepStrictEqual(other,bank))
    const result=read('runs/s7/'+run+'.json')
    assert.equal(result.limit,1500)
    const games=s.modes.flatMap(mode=>Object.keys(bank).flatMap(enemy=>result.rows
      .find(row=>row.id===name&&row.enemy===enemy&&row.m===mode).rows.slice(0,2*s.n)))
    scores[name]=pack(games,bank,s)
  }
  return {key:key(m),scores}
}
if(import.meta.main){
  const {withPool}=await import('../../season4/pool.js')
  const [tag='cycle1',flag]=process.argv.slice(2)
  assert.match(tag,/^[a-z0-9-]+$/i)
  const root='runs/s7/pop-'+tag,m=validate(read(root+'-lock.json'))
  if(flag==='import')once('season7/population/history.json',historicalCache(m))
  const cache=flag==='replay'?null:read('season7/population/history.json')
  const historical=cache&&cache.key===key(m)?cache.scores:{}
  const panels={historical,evolving:{},founders:{}}
  await withPool(async(play,usage)=>{
    for(const [panel,bank] of Object.entries({evolving:m.current,founders:m.founders,historical:m.historical})){
      const s=m.schedule[panel==='founders'?'evolving':panel]
      for(const [name,actor] of Object.entries(m.players)){
        if(panels[panel][name])continue
        const games=await play(requests(actor,bank,s))
        panels[panel][name]=pack(games,bank,s)
        console.log(panel,name,games.length,usage.jobs,usage.ticks)
        save(root+'-progress.json',{lock:m.lock,panels,usage})
      }
    }
    once(root+'-boards.json',{lock:m.lock,panels,usage})
  },Number(process.env.S4_MAX_WORKERS||5))
}
