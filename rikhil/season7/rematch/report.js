import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {read} from '../../season6/common.js'
import {archive} from './files.js'
import {plan,recipes} from './plan.js'
import {entrants,controls} from './weights.js'
import {metrics,duplicates} from './stats.js'
import {interval} from '../stats.js'
import {build} from '../builds.js'
const sha=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
export function verify({kind,ids,rows,usage,recipe,hashes}){
  assert.deepEqual(recipe,recipes[kind])
  const jobs=plan(kind,ids,recipe),starts=new Map(),settings=new Map(),unique=new Set()
  assert.equal(rows.length,jobs.length)
  assert.equal(rows.length,usage.jobs)
  assert.equal(rows.reduce((sum,r)=>sum+r.ticks,0),usage.ticks)
  for(const id of [...ids,...Object.keys(controls)])assert.equal(hashes[id],sha(entrants[id]??controls[id]))
  for(const [i,r] of rows.entries()){
    const job=jobs[i]
    for(const key of Object.keys(job))assert.equal(r[key],job[key])
    assert.ok(r.ticks>=2&&r.ticks<=recipe.limit&&r.ticks%2===0)
    assert.ok([-1,0,1].includes(r.result))
    assert.equal(r.timeout,!!(!r.result&&r.ticks>=recipe.limit))
    assert.ok(Number.isInteger(r.side)&&r.positions.length===2&&r.positions.flat().length===4&&
      r.positions.flat().every(x=>Number.isFinite(x)))
    const start=JSON.stringify([r.side,r.positions])
    if(!starts.has(r.seed))starts.set(r.seed,start)
    else assert.equal(start,starts.get(r.seed),'Initial placement differs')
    unique.add(start)
    if(['switch','script'].includes(kind)){
      const tank=kind==='switch'?42:r.enemy
      const equipment=build(tank,r.stats)
      if(kind==='switch')assert.deepEqual(equipment,controls.Cross.build)
      const config=JSON.stringify([equipment,r.noise,r.dodge,r.style])
      if(!settings.has(r.seed))settings.set(r.seed,config)
      else assert.equal(settings.get(r.seed),config,'Script strength or loadout differs')
      assert.equal(r.activity.calls*2,r.ticks)
    }
  }
  assert.equal(starts.size,unique.size,'Repeated placements under different seeds')
  return {starts:starts.size,positionDigest:sha([...starts]),scriptSetups:settings.size}
}
export function summarizePanel(input,reference){
  const {ids,rows,kind,usage,recipe,hashes}=input
  const audit=verify(input)
  if(reference){
    assert.equal(kind,'settled')
    assert.equal(reference.kind,'camera')
    assert.deepEqual(reference.ids,ids)
    assert.deepEqual(verify(reference),audit)
    assert.deepEqual(reference.hashes,hashes)
  }
  const grouped=Object.fromEntries(ids.map(id=>[id,rows.filter(r=>r.id===id)]))
  const scores={}
  for(const id of ids){
    const a=grouped[id]
    const m=metrics(kind,a,id==='Squall'?null:grouped.Squall)
    if(reference)m.vsNative=interval(a,reference.rows.filter(r=>r.id===id),4000,1170090002)
    scores[id]=m
  }
  const games=Object.fromEntries(ids.map(id=>[id,grouped[id].map(g=>[g.result,g.ticks])]))
  const result={kind,ids,recipe,hashes,usage,audit,scores,duplicates:duplicates(grouped),games}
  if(kind==='script'){
    const builds=new Map()
    for(const r of rows){
      const key=r.enemy+'-'+Number(r.fast)
      if(builds.has(key))assert.deepEqual(builds.get(key),r.stats)
      else builds.set(key,r.stats)
    }
    const unique=new Set([...builds].map(([key,v])=>JSON.stringify([key.split('-')[0],v])))
    result.audit.scriptLoadouts=builds.size
    result.audit.distinctLoadouts=unique.size
  }
  return result
}
if(import.meta.main){
  const kind=process.argv[2]
  if(!Object.hasOwn(recipes,kind))throw Error('Unknown comparison')
  const raw=k=>read(archive(k,process.argv[3]))
  const panel=summarizePanel(raw(kind),kind==='settled'?raw('camera'):null)
  for(const [id,m] of Object.entries(panel.scores))console.error(kind,id,kind==='switch'?
    [m.script.points,m.camera.points,m.delta.mean]:[m.w,m.l,m.d,m.weighted?.mean??m.points])
  console.log(JSON.stringify(panel))
}
