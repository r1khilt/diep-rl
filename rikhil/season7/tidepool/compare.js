// Recover both-seat schedules for the published, frozen transfer gate.
import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {Rapid5} from '../sundial/speed.js'
import {target,rivals} from '../weir/fit.js'
import {entireField} from '../sextant/panel.js'
import {schedule,reference} from './game.js'

const get=k=>read('season7/tidepool/'+k+'.json')
const shifts=['heavy','reduced','slowIn','hard','split','fastIn','uneven','jitter']
const off=Object.fromEntries(['Gunner','AutoGunner','AutoTrapper','Battleship','Factory','Trapper'].map(k=>[k,entireField[k]]))
export function design(id,test){
  assert.ok(['variable','rapid'].includes(id)&&['burst','shift','off'].includes(test))
  const pilot=id==='rapid'?Rapid5:reference,base=id==='rapid'?'Rapid5':'Variable'
  const start=id==='rapid'?2058050000:2058000000
  const model=get('early')
  assert.deepEqual(model,{early:true,releases:3,margin:.04})
  const players={[base]:{},Reef:{force:true},Tidepool:{model}}
  const common={pilot,base,players,limit:1500}
  if(test==='burst')return {...common,seed:start,n:24,bench:{...target,...rivals(start+10000,7)},conditions:['burst']}
  if(test==='shift')return {...common,seed:start+20000,n:6,bench:rivals(start+30000,4),conditions:shifts}
  return {...common,seed:start+40000,n:2,bench:off,conditions:['burst']}
}
export function panel(id,test,data){
  const spec=design(id,test),name=id+'-'+test
  const {seed,n,bench,conditions,players,limit}=spec
  const tasks=Array.from(schedule(seed,n,bench,conditions))
  const rows=data??get(name+'-rows'),games={}
  assert.equal(rows.length,tasks.length)
  let ticks=0
  for(const k of Object.keys(players))games[k]=rows.map((r,i)=>{
    const g=r[k],{seed,seat,enemy,condition}=g
    assert.deepEqual({seed,seat,enemy,condition},tasks[i])
    assert.ok(Number.isInteger(g.ticks)&&g.ticks>0&&g.ticks<=limit)
    assert.ok(g.hp.length===2&&g.hp.every(Number.isFinite))
    assert.equal(g.result,Number(g.hp[0]>0)-Number(g.hp[1]>0))
    ticks+=g.ticks
    return g
  })
  const usage={games:rows.length*Object.keys(players).length,ticks}
  assert.deepEqual(usage,get('report').ledger[name])
  return {spec,games,usage}
}
