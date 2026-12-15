import assert from 'node:assert/strict'
import {save,read} from '../../season6/common.js'
import {createAgent} from '../../season4/agents.js'
import {clock} from '../kittiwake/clock.js'
import {streams} from '../polar/cost.js'
import {digest} from '../matched.js'
import {z} from '../builds.js'
import {trajectory} from '../aster/trajectory.js'
import {league,focus} from '../zenith/recipe.js'
import {transit} from './flight.js'

const pilot=focus.HeliosPress
const mirrors=Object.fromEntries(Object.entries(league).filter(([,w])=>w.build.tank===42))
const sets={
  mirrors:{seed:2008500000,bench:mirrors,feeds:['lag3','lag5','lag8','lag10','thin','longView']},
  varied:{seed:2008501000,bench:focus,feeds:['lag4','lag6','lag7','lag9','longEven','displaced']}
}
const keys=['linear','aster','replay','cassini']
export function assess({seed,enemy,mode,side,frames,ticks}){
  const baseline=trajectory(z*side/2,'map'),q=transit(side),timer=clock()
  const act=createAgent(pilot,side)
  const pending=new Map()
  const errors=[],sums=Object.fromEntries(keys.map(k=>[k,0]))
  for(const f of frames){
    const a=act(f),s=timer.observe(f)
    const p=baseline.observe(s,a)
    const due=pending.get(s.t)??[]
    for(const r of due){
      const row=[r.h,...keys.map(k=>Math.hypot(s.x-r[k].x,s.y-r[k].y))]
      for(const [i,k] of keys.entries())sums[k]+=row[i+1]
      errors.push(row)
    }
    const offset=Math.max(2,Math.min(16,s.c.offset))
    const {horizon:h,measured:replay,forecast:cassini}=q.observe(s,offset-1)
    if(s.t>=64&&s.half&&s.c.points>=4&&offset>=3&&offset<=12){
      const project=v=>({x:s.x+h*v.ux,y:s.y+h*v.uy})
      const row={h,linear:project(s),aster:project(p),replay,cassini}
      if(!pending.has(s.t+h))pending.set(s.t+h,[])
      pending.get(s.t+h).push(row)
    }
    q.remember(s,a)
    timer.remember(s,a)
  }
  return {seed,enemy,mode,ticks,frames:frames.length,n:errors.length,sums}
}
export function measure(id){
  const {seed,bench,feeds}=sets[id]
  const tape=streams(Object.keys(bench),seed,bench,pilot,feeds)
  return {bench:digest(bench),pilot:digest(pilot),rows:tape.map(assess)}
}
export function audit(id,q=read('season7/cassini/'+id+'.json')){
  const {seed,bench,feeds}=sets[id]
  assert.deepEqual([q.bench,q.pilot,q.rows.length],[digest(bench),digest(pilot),Object.keys(bench).length*feeds.length])
  const results={}
  for(const [i,r] of q.rows.entries()){
    assert.deepEqual([r.seed,r.enemy,r.mode],[seed+i,Object.keys(bench)[Math.floor(i/feeds.length)],feeds[i%feeds.length]])
    assert.ok([r.n,r.frames,r.ticks].every(Number.isSafeInteger)&&r.ticks>0&&r.ticks<=600&&
      r.n>=0&&r.n<=r.frames&&r.frames<=Math.ceil(r.ticks/2))
    assert.deepEqual(Object.keys(r.sums),keys)
    for(const name of [r.mode,'all']){
      const t=results[name]??={n:0}
      t.n+=r.n
      for(const [k,v] of Object.entries(r.sums)){
        assert.ok(Number.isFinite(v)&&v>=0)
        t[k]=(t[k]??0)+v
      }
    }
  }
  for(const row of Object.values(results)){
    assert.ok(row.n>0)
    for(const k of keys)row[k]/=row.n
  }
  return results
}
if(import.meta.main){
  const [op,...ids]=process.argv.slice(2)
  assert.ok(['run','report'].includes(op))
  for(const id of ids){
    assert.ok(Object.hasOwn(sets,id))
    const q=op==='run'?measure(id):undefined
    const totals=audit(id,q)
    if(q)save('season7/cassini/'+id+'.json',q)
    for(const [key,row] of Object.entries(totals))
      console.log(id,key,row.n,...keys.map(k=>row[k].toFixed(3)))
  }
}
