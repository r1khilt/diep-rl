// Replay larger Trim models in the released Vortex. Freeze the gate, warmup,
// build, outer pilot and every other network. Only the tactical predictor varies.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {Vortex} from './recipe.js'
import {config} from '../trim/data.js'
import {trained} from '../trim/study.js'
import {verify as expectile} from '../expectile/archive.js'
import {audit} from '../gust/archive.js'
import {rivals} from '../gust/recipe.js'
import {check,modes} from '../polar/bench.js'
import {table} from '../polar/paired.js'
import {experiment} from '../polar/experiment.js'
import {streams,measure} from '../polar/cost.js'
import {entireField} from '../sextant/panel.js'
import {digest} from '../matched.js'

const stage='trimlarge'
export function transplant(p){
  const {gate,warm,stride}=Vortex.pilot.trim
  assert.ok(gate==='rapid'&&warm===72&&stride===96)
  assert.ok(!p.gate&&!p.warm&&p.stride===stride)
  const trim={...p,gate,warm}
  return {...Vortex,pilot:{...Vortex.pilot,trim}}
}
export function fits(variant='both'){
  const q=trained(stage,variant)
  const {arms,counts,summary}=audit(stage,q,variant,config)
  assert.equal(q.fits.mc.length,2)
  assert.equal(digest(q.manifest),digest(trained(stage,'both').manifest))
  return {counts,summary,arms}
}
export function roster(design){
  const {arms:{DoubleQ,MC}}=fits()
  const list={Vortex,Large:transplant(DoubleQ),Monte:transplant(MC)}
  if(design==='basic')return {...list,Defer:transplant({stride:96,constant:0}),
    Margin:transplant({...DoubleQ,margin:.09})}
  if(design==='architecture'){
    for(const [variant,key] of [['mlp','MLP'],['attention','Attention'],['gru','GRU']]){
      const {arms}=fits(variant)
      list[key]=transplant(arms.DoubleQ)
      list[key+'Monte']=transplant(arms.MC)
    }
  }else if(design==='implicit'){
    const {arms}=expectile(stage)
    assert.deepEqual(arms.DoubleQ,DoubleQ)
    assert.deepEqual(arms.MC,MC)
    for(const id of ['IQL','Ratio','Clone','Limited'])list[id]=transplant(arms[id])
  }else if(design==='replicate'||design==='paired'){
    const {arms}=expectile(stage)
    const compare={Vortex,Ratio:transplant(arms.Ratio)}
    return design==='paired'?compare:{...compare,Large:transplant(DoubleQ),Limited:transplant(arms.Limited)}
  }else assert.equal(design,'compact')
  return list
}
const focus=['Triplet','PentaShot','Auto5','Twin','MachineGun','TripleTwin','FlankGuard','TwinFlank']
const extra=['Gunner','Sprayer','Auto3','Annihilator','Rocketeer','Hunter','Streamliner','Predator']
const simple=['open','clean','sampled','burst']
const varied=[...simple,'half','near','physics','loss','jitter','uneven']
const all=Object.keys(modes)
const design=(seed,n,bench,conditions,kind)=>({seed,n,bench,conditions,kind})
export const cases={
  quill:design(1788500000,4,rivals([...focus,...extra],1788800000,2),varied,'paired'),
  broader:design(1788510000,8,rivals([...focus,...extra],1788810000,3),all,'replicate'),
  untrained:design(1788520000,6,rivals(['Twin','TripleShot','Destroyer','TwinFlank','OctoTank','Hunter',
    'AutoGunner','Hybrid','Fighter','Booster','Ranger','GunnerTrapper'],1788820000,3),all,'replicate'),
  quillfield:design(1788530000,8,entireField,all,'replicate'),
  triad:design(1788540000,14,rivals(['PentaShot','Triplet','TripleTwin'],1788830000,6),all,'paired'),
  larger:design(1787900000,2,rivals(focus,1788360000),simple,'basic'),
  components:design(1787910000,4,rivals([...focus,...extra],1788370000),varied,'architecture'),
  likelihood:design(1787920000,4,rivals([...focus,...extra],1788380000),varied,'implicit'),
  largefield:design(1787930000,6,entireField,all,'compact'),
  largefans:design(1787940000,8,rivals(['PentaShot','TripleTwin','Triplet'],1788390000,5),all,'basic'),
  largebroad:design(1787950000,5,rivals([...focus,...extra],1788400000,3),all,'compact')
}
export function spec(k){
  assert.ok(Object.hasOwn(cases,k))
  const {kind,...base}=cases[k]
  return {...base,players:roster(kind),limit:1500}
}
export function report(k){
  const c=spec(k),g=check(c,read('season7/gannet/'+k+'.json'))
  for(const [id,r] of Object.entries(g)){
    const {after:a,delta:d,grid}=table(r,g.Vortex,c.seed,false)
    console.log(k,id,a.w,a.l,a.d,...[a.mean,d.mean,d.lo,d.hi].map(x=>(x*100).toFixed(3)),JSON.stringify(grid))
  }
}
export function timing(){
  const bench=Object.fromEntries(focus.slice(0,5).map(k=>[k,entireField[k]]))
  const data=streams(Object.keys(bench),1787960000,bench,Vortex,['clean','center','near','burst'])
  const all={...roster('architecture'),...roster('implicit')}
  const q=measure(data,all,7)
  save('season7/gannet/trim-cost.json',q)
  for(const [id,r] of Object.entries(q.results))console.log(id,q.frames,r.medianCPU,r.p95)
}
if(import.meta.main){
  const [op,...args]=process.argv.slice(2)
  if(op==='cost')timing()
  else if(op==='report')for(const k of args)report(k)
  else{
    const keys=op==='pack'?args.slice(1):args
    assert.ok(keys.length>0)
    await experiment('gannet',Object.fromEntries(keys.map(k=>[k,spec(k)])))
  }
}
