import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {rivals} from '../gust/recipe.js'
import {check,plan} from '../polar/bench.js'
import {table} from '../polar/paired.js'
import {streams,measure} from '../polar/cost.js'
import {experiment} from '../polar/experiment.js'
import {entireField} from '../sextant/panel.js'
import {classes,shifted,Cirrus,panels as study} from './collect.js'
import {compile} from './index.js'
import {width,horizons,odd} from './motion.js'

export function audit(q=read('season7/monsoon/fit.json')){
  const {meta,models,probes,reports,hp}=q
  assert.deepEqual(meta.manifest,read('season7/monsoon/manifest.json'))
  assert.deepEqual([meta.width,meta.horizons,meta.odd],[width,horizons,odd])
  for(const k in study){
    const r=meta.manifest[k],s=study[k]
    assert.equal(r.hash,digest(s))
    assert.equal(r.jobs,plan(s).length)
    assert.ok(r.visible<=r.frames&&r.frames<=r.ticks)
    assert.ok(meta.parts[k].n<=r.visible&&meta.parts[k].columns===width+3*horizons.length)
    assert.match(meta.parts[k].sha256,/^[0-9a-f]{64}$/)
  }
  assert.deepEqual(hp,{epochs:14,batch:512,rate:.0025,hidden:48,trials:2})
  const nets={}
  let worst=0
  for(const mode of ['short','long']){
    for(const [i,v] of models[mode].entries()){
      assert.equal(v.seed,1794500000+i)
      assert.equal(v.history.length,hp.epochs)
      assert.ok(v.history.every(x=>x>=0&&Number.isFinite(x)))
    }
    const spec=nets[mode]={mode,models:models[mode].map(r=>r.weights)}
    const predict=compile(spec)
    const rows=probes.filter(p=>p.mode===mode)
    assert.ok(rows.length>=20)
    for(const {x,y} of rows){
      const z=predict(x)
      assert.equal(z.length,y.length)
      for(const [i,w] of z.entries())worst=Math.max(worst,Math.abs(w-y[i]))
    }
  }
  assert.ok(worst<2e-5)
  for(const k of ['val','fresh'])for(const name of ['short','long','constant','coast']){
    const v=reports[k][name]
    for(const series of ['count','distance','lateral','forward']){
      assert.equal(v[series].length,horizons.length)
      assert.ok(v[series].every(n=>Number.isFinite(n)&&n>=0))
    }
    assert.equal(v.count[0],meta.parts[k].n)
  }
  return {nets,worst,checks:probes.length}
}
const {nets}=audit()
export const net=(opts={})=>({...Cirrus,monsoon:{...nets.long,...opts}})
export const rules=opts=>({...Cirrus,monsoon:{blend:0,...opts}})
export const players={Cirrus,Exact:rules({choice:'exact'}),Shift:rules({shift:true}),Short:net(nets.short),
  Long:net(),Projected:net({shift:true}),Locked:net({shift:true,choice:'exact'})}
const design=(seed,n,bench,conditions,actors=players)=>({seed,n,limit:1500,players:actors,bench,conditions})
const oddDelay=['lag1','lag3','lag5','lag7','lag9']
const other=['nearOdd','mid','thin','displaced','longView']
export const panels={
  replay:design(1794200000,4,Object.fromEntries(['Twin','Triplet','PentaShot'].map(k=>[k,entireField[k]])),
    oddDelay,{Cirrus,Exact:players.Exact,Monsoon:players.Locked}),
  first:design(1794100000,2,rivals(classes,1794830000),oddDelay),
  repeat:design(1794110000,5,rivals(classes,1794840000,4),oddDelay),
  transfer:design(1794120000,4,rivals(classes,1794850000,4),other),
  outside:design(1794130000,4,rivals(shifted,1794860000,4),other),
  control:design(1794140000,2,rivals(classes,1794870000,2),['half','near','lag4','lag8','burst','clean'])
}
export function results(k){
  const c=panels[k],g=check(c,read('season7/monsoon/'+k+'.json'))
  for(const [id,r] of Object.entries(g)){
    const {after:a,delta:d}=table(r,g.Cirrus,c.seed,false)
    const parts=c.conditions.map(cond=>r.reduce((s,x)=>s+(x.condition===cond?x.result+1:0),0)/2)
    console.log(k,id,a.w,a.l,a.d,...[a.mean,d.mean,d.lo,d.hi].map(x=>(100*x).toFixed(2)),parts.join('/'))
  }
}
if(import.meta.main){
  const [op,...keys]=process.argv.slice(2)
  if(op==='report')keys.forEach(results)
  else if(op==='cost'){
    const traces=streams(classes,1794080000,entireField,Cirrus,oddDelay)
    save('season7/monsoon/cost.json',measure(traces,players,7))
  }else if(op==='verify'){
    const {checks,worst}=audit()
    console.log(checks,worst)
  }else await experiment('monsoon',panels)
}
