import {interval} from '../stats.js'
import {summarize} from '../league.js'
import {timing as transport} from '../fairness/evidence.js'
import {read,save} from '../../season6/common.js'
import {existsSync} from 'node:fs'
import {profile} from '../transfer/stress.js'
import {dev,players,timing} from './recipe.js'
import assert from 'node:assert/strict'
export const seed=630000000,n=32,limit=1500
export function panel(input){
  const {modes,bench}=dev
  const rivals=Object.keys(bench),ids=Object.keys(players)
  const {rows,usage}=input
  assert.deepEqual([input.seed,input.n,input.limit],[seed,n,limit])
  assert.equal(rows.length,ids.length*modes.length*rivals.length)
  const by={},summary={}
  for(const [i,id] of ids.entries()){
    const games=[]
    for(const [j,m] of modes.entries())for(const [k,enemy] of rivals.entries()){
      const cell=rows[(i*modes.length+j)*rivals.length+k]
      assert.deepEqual([cell.id,cell.m,cell.enemy,cell.rows.length],[id,m,enemy,2*n])
      for(const [l,g] of cell.rows.entries()){
        assert.deepEqual([g.seed,g.condition,g.seat],[seed+10000*j+(l>>1),m,l%2])
        games.push({...g,enemy})
      }
    }
    by[id]=games
  }
  const filter={
    all:()=>true,skimmer:g=>bench[g.enemy].build.tank===54,other:g=>bench[g.enemy].build.tank!==54,
    ...Object.fromEntries(rivals.map(id=>[id,g=>g.enemy===id]))
  }
  for(const id of ids){
    const details={}
    for(const [group,test] of Object.entries(filter)){
      const g=by[id].filter(test)
      const diffs=Object.fromEntries(ids.filter(k=>k!==id).map(other=>[other,interval(g,by[other].filter(test))]))
      details[group]={...summarize(g),diffs}
    }
    summary[id]={details,outcomes:by[id].map(g=>g.result)}
  }
  assert.equal(usage.jobs,Object.values(by).flat().length)
  assert.equal(usage.ticks,summarize(Object.values(by).flat()).ticks)
  return {seed,n,limit,modes,rivals,usage,summary}
}
if(import.meta.main){
  assert.deepEqual(dev,read('runs/s7/summit-in.json'))
  const score=panel(read('runs/s7/summit.json'))
  const path='runs/s7/transfer7-summit.json'
  let stress
  if(existsSync(path)){
    const r=read(path)
    assert.deepEqual(r.spec,{...timing,profiles:Object.fromEntries(Object.entries(timing.profiles).map(([k,p])=>[k,profile(p)]))})
    stress=transport(r)
  }
  save('season7/summit/summary.json',{score,stress})
  for(const [id,{details}] of Object.entries(score.summary)){
    const {w,l,d,points,diffs}=details.all
    console.log(id,w,l,d,points,diffs.Kestrel,details.other.diffs.Kestrel?.mean)
  }
}
