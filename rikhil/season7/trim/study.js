// Structured residual control at several legal speed levels.
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {file,read,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {player,allocation} from '../ballast/recipe.js'
import {audit,extract} from '../gust/archive.js'
import {rivals} from '../gust/recipe.js'
import {evaluate,verify,plan} from '../gust/evaluate.js'
import {table} from '../polar/paired.js'
import {config} from './data.js'
import {pack} from '../gust/study.js'

export const trained=(stage,variant='both')=>read('season7/trim/'+stage+'-'+variant+'.json')
const problems=['Tank','Twin','Triplet','TripleTwin','PentaShot','Auto5','MachineGun','TwinFlank']
const extra=['FlankGuard','Sprayer','QuadTank','Gunner','Auto3','TripleShot','Annihilator','Rocketeer']
const settings=['center','open','half','burst']
const rough=['physics','near','far','uneven','loss','jitter']
const design=(seed,n,level,bench,conditions,limit=1500)=>({seed,n,level,bench,conditions,limit})
export const panels={
  trial:design(1786000000,1,0,rivals(problems.slice(0,2),1788200000),['center','burst'],450),
  dev:design(1786100000,4,3,rivals(problems,1788210000),settings),
  transfer:design(1786200000,5,5,rivals(problems,1788220000,2),rough),
  low:design(1786300000,6,0,rivals(problems,1788230000,2),[...settings,...rough]),
  medium:design(1786400000,6,4,rivals([...problems,...extra],1788240000,2),[...settings,...rough]),
  high:design(1786500000,6,6,rivals([...problems,...extra],1788250000,2),[...settings,...rough]),
  unseen:design(1786600000,6,5,rivals([...problems,...extra],1788260000,2),[...settings,...rough])
}
export function spec(id,arms){
  assert.ok(Object.hasOwn(panels,id))
  const {level,...p}=panels[id]
  const stride=96,fixed=constant=>({stride,constant})
  const {MC,DoubleQ}=arms
  return {kind:'evaluation',adapter:'trim',stride,pilot:player(allocation(level)),...p,
    players:{Pilot:fixed(0),Step:fixed(2),Drive:fixed(3),Cut:fixed(4),Inside:fixed(5),
      MC,DoubleQ,Greedy:{...DoubleQ,margin:0}}}
}
export function report(c,q){
  const rows=verify(c,q)
  return Object.fromEntries(Object.entries(rows).map(([name,x])=>[name,{
    ...table(x,rows.Pilot,c.seed),active:x.filter(g=>g.visits).length,changed:x.filter(g=>g.changes).length
  }]))
}
if(import.meta.main){
  const [op,stage,...args]=process.argv.slice(2)
  assert.ok(['trimcheck','trim','trimlarge'].includes(stage))
  assert.ok(['export','verify','run','report','save','show','pack'].includes(op))
  if(op==='export'||op==='verify'){
    const [variant='both',n='2']=args
    const q=op==='export'?extract(stage,+n,variant,config):trained(stage,variant)
    const {counts,summary}=audit(stage,q,variant,config)
    console.log(stage,counts,summary)
  }else{
    const {arms}=audit(stage,trained(stage),'both',config)
    const start=op==='pack'?+args.shift():0
    assert.ok(args.length>0)
    for(const [i,key] of args.entries()){
      const c=spec(key,arms),tag='gust-test-'+stage+'-'+key
      const raw='runs/s7/'+tag+'.json',dest='season7/trim/'+stage+'-'+key+'.json'
      console.log(key,plan(c).length*Object.keys(c.players).length,digest(c))
      if(op==='show')continue
      if(op==='pack'){pack(stage,key,start+i,c);continue}
      if(op==='run')assert.ok(!existsSync(file(raw)))
      const q=op==='run'?await evaluate(c,raw):read(op==='save'?raw:dest)
      const results=report(c,q)
      if(op!=='report')save(dest,q)
      for(const [id,v] of Object.entries(results)){
        const {w,l,d,mean}=v.after
        console.log(id,w,l,d,...[mean,v.delta.mean,v.delta.lo,v.delta.hi].map(x=>(100*x).toFixed(3)),v.active,v.changed)
      }
    }
  }
}
