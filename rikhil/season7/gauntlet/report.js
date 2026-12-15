// Reconstruct both sides of a comparison from the registered schedule.
// A comparison slot always has the specialist's name. The control plays
// the previous pool in a balanced rotation within each slot.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {hash} from '../population/population.js'
import {interval} from '../stats.js'
import {locked,lanes,path,schedule} from './field.js'

const settings=[
  {id:'normal',name:'Clean',description:'Four specialists with full-rate controls and no added delay for either player.'},
  {id:'pressure',name:'Delay',description:'Four specialists with two ticks of input delay and two ticks of camera delay for both players. Two matchups add jitter and burst loss.'}
]
const maps={open:'Open map',standard:'Center start',arena:'Offset start',danny:'Large map with shapes'}
const timing={fixed:'2 ticks each way',combined:'2 ticks each way, jitter and burst loss'}
export const groups={
  all:r=>r.specialty===r.lane,
  normal:r=>r.specialty===r.lane&&r.lane==='normal',
  pressure:r=>r.specialty===r.lane&&r.lane==='pressure',
  cross:r=>r.specialty!==r.lane
}
export function tally(rows){
  assert.ok(rows.length)
  const w=rows.filter(r=>r.result===1).length,l=rows.filter(r=>r.result===-1).length
  const d=rows.length-w-l
  return {w,l,d,score:(w+d*.5)/rows.length}
}
export function expand(bank,values,control=false){
  const jobs=schedule(bank),opponents=control?schedule(bank,true):jobs
  const roster=new Map(bank.manifest.challenges.map(c=>[c.name,c]))
  assert.equal(values.length,jobs.length,'Incomplete schedule')
  return jobs.map(({seed,seat,enemy,mode,limit},i)=>{
    const lane=mode==='clean'?'normal':'pressure'
    const [result,ticks]=values[i]
    assert.ok(values[i].length===2&&[-1,0,1].includes(result)&&Number.isInteger(ticks)&&ticks>0&&ticks<=limit,'Bad outcome')
    return {seed,seat,enemy,lane,condition:lane+'/'+enemy,specialty:roster.get(enemy).specialty,
      opponent:opponents[i].enemy,result,ticks}
  })
}
export function restore(bank,raw,followup=false){
  const {digest,...body}=raw
  assert.equal(digest,hash(body),'Edited duel archive')
  assert.equal(body.lock,bank.manifest.lock,'Foreign schedule')
  const players=Object.keys(bank.players)
  assert.deepEqual(Object.keys(body.outcomes),followup?players.filter(id=>id!=='Tidal'):['Original',...players])
  return Object.fromEntries(Object.entries(body.outcomes).map(([name,values])=>
    [name,expand(bank,values,followup||name==='Original')]))
}
export function compare(rows,reference){
  return Object.fromEntries(Object.entries(groups).map(([id,filter])=>
    [id,interval(rows.filter(filter),reference.filter(filter))]))
}
export function report(raw,controls){
  const bank=locked(),{manifest:{challenges,lock,n,limit,version}}=bank
  const {Original,...data}=restore(bank,raw)
  const before={Tidal:Original,...restore(bank,controls,true)}
  const players=Object.keys(bank.players)
  const each=fn=>Object.fromEntries(players.map(player=>[player,fn(player)]))
  const cells=field=>players.flatMap(player=>challenges.flatMap(({name:enemy})=>lanes.map(lane=>{
    const rows=field[player].filter(r=>r.lane===lane&&r.enemy===enemy)
    assert.equal(rows.length,2*n)
    return {player,enemy,lane,...tally(rows)}
  })))
  const games=[...Object.values(data),...Object.values(before)].flat()
  return {version,lock,totalGames:games.length,totalTicks:games.reduce((s,r)=>s+r.ticks,0),n,limit,
    players,lanes:settings,challenges:challenges.map(c=>({...c,
      normal:maps[c.map]+' · full rate',pressure:maps[c.map]+' · '+timing[c.delay]})),
    rows:cells(data),baseline:cells(before),
    intervals:each(p=>compare(data[p],before[p])),
    standings:Object.fromEntries(Object.entries(groups).map(([key,filter])=>
      [key,each(p=>({original:tally(before[p].filter(filter)),gauntlet:tally(data[p].filter(filter))}))])),
    digest:raw.digest,controlsDigest:controls.digest}
}
if(import.meta.main){
  const action=process.argv[2]
  const load=name=>read(action==='publish'?'runs/s7/gauntlet-'+name+'.json':path+name+'.json')
  const raw=load('duels'),controls=load('controls')
  const output=report(raw,controls)
  if(action==='publish'){
    save(path+'duels.json',raw)
    save(path+'controls.json',controls)
    save('dashboard/gauntlet.json',output)
  }else{
    assert.deepEqual(output,read('dashboard/gauntlet.json'))
    if(action==='replay'){
      assert.deepEqual(raw,read('runs/s7/gauntlet-duels.json'))
      assert.deepEqual(controls,read('runs/s7/gauntlet-controls.json'))
    }
  }
  for(const [id,table] of Object.entries(output.standings)){
    console.log(id)
    console.table(output.players.map(player=>{
      const {original,gauntlet}=table[player]
      return {player,original:original.score,...gauntlet,...output.intervals[player][id]}
    }))
  }
}
