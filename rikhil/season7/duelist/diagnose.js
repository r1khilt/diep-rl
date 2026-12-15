import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {arms} from './index.js'
import {interval} from '../stats.js'
import {summarize} from '../league.js'

const key=g=>[g.seed,g.seat,g.condition,g.enemy]
const index=({result})=>1-result
const mask=(rows,k)=>rows.map(g=>({...g,result:g.result===k?1:-1}))

// Rows are baseline W/D/L, columns are challenger W/D/L. Pair all games
// from each start together, including the different opponents and both seats.
export function transitions(challenger,base,seed){
  const table=Array.from({length:3},()=>[0,0,0])
  assert.equal(challenger.length,base.length)
  for(const [i,g] of challenger.entries()){
    assert.deepEqual(key(g),key(base[i]))
    table[index(base[i])][index(g)]++
  }
  const delta=k=>interval(mask(challenger,k),mask(base,k),4000,seed)
  return {table,points:interval(challenger,base,4000,seed),wins:delta(1),draws:delta(0),losses:delta(-1)}
}

export function analyze({records,seed,fixed}){
  const {Kestrel,learned}=records
  const out={}
  // Kestrel adds specialists to Cross. Against other Spread Shot pilots
  // the two can yield the same games. Show the sensitivity to their weight.
  const dropCross=r=>r.enemy!=='Cross'
  for(const [id,games] of Object.entries(records)){
    const conditional={}
    for(let k=-1;k<arms.length;k++){
      const subset=learned.map((g,i)=>(g.code??-1)===k?games[i]:null).filter(Boolean)
      if(subset.length)conditional[arms[k]?.name??'inactive']=summarize(subset)
    }
    const run=enemy=>games.filter(r=>r.enemy===enemy).map(r=>[r.seed,r.seat,r.result,r.ticks,r.code])
    const repeated=JSON.stringify(run('Kestrel'))===JSON.stringify(run('Cross'))
    out[id]={...summarize(games),conditional,repeated,withoutCross:summarize(games.filter(dropCross))}
    if(id!=='Kestrel')out[id].withoutCross.vsPilot=interval(games.filter(dropCross),Kestrel.filter(dropCross),4000,seed)
    if(id!=='Kestrel')out[id].vsPilot=transitions(games,Kestrel,seed)
  }
  let changed=0
  for(const [i,g] of learned.entries()){
    const control=g.code===fixed?records.fixed[i]:!g.code?Kestrel[i]:null
    if(g.code!==fixed&&g.code!==null)changed++
    if(control){
      assert.deepEqual(key(g),key(control))
      assert.equal(g.result,control.result,'Same option produced a different result')
      assert.equal(g.ticks,control.ticks,'Same option produced a different game duration')
    }
  }
  out.learned.changedFromFixed=changed
  out.learned.vsFixed=transitions(learned,records.fixed,seed)
  return out
}
export function compact(run){
  const {seed,n,limit,opponents,modes,fixed,reports,records}=run
  const games={}
  for(const [id,rows] of Object.entries(records)){
    assert.equal(rows.length,n*modes.length*opponents.length*2)
    games[id]=rows.map((g,i)=>{
      const j=Math.floor(i/(2*opponents.length))
      assert.deepEqual(key(g),[seed+j,i%2,modes[j%modes.length],opponents[Math.floor(i/2)%opponents.length]])
      return [g.result,g.code]
    })
  }
  return {seed,n,limit,opponents,modes,fixed,games,
    scores:Object.fromEntries(Object.entries(reports).map(([id,{w,l,d,versus}])=>[id,{w,l,d,versus}]))}
}

if(import.meta.main){
  const [input,name='duelist-analysis']=process.argv.slice(2)
  assert.ok(/^duelist[\w.-]+$/.test(name))
  const run=read(input),analysis=analyze(run)
  save('runs/s7/'+name+'.json',{input,analysis,...compact(run)})
  for(const [id,g] of Object.entries(analysis)){
    console.log(id,g.w,g.l,g.d,g.points,g.vsPilot?.points)
    if(g.vsPilot)console.table(g.vsPilot.table)
  }
  console.log('Learned vs fixed',analysis.learned.vsFixed)
}
