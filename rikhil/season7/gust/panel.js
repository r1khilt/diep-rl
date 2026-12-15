import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {file,read,save} from '../../season6/common.js'
import {compile} from '../memory/network.js'
import {decode} from './index.js'
import {compare,evaluate,plan} from './evaluate.js'
import {rivals,config,focus,extra,transfer} from './recipe.js'
import {brief} from '../polar/paired.js'
export function parity(fit){
  let count=0,worst=0
  const check=(a,b)=>{
    assert.equal(a.length,b.length)
    for(const [i,v] of a.entries())worst=Math.max(worst,Math.abs(v-b[i]))
    assert.equal(a.indexOf(Math.max(...a)),b.indexOf(Math.max(...b)))
  }
  for(const {x,logits,value} of fit.probe){
    const infer=compile(fit.net)
    assert.equal(x.length,logits.length)
    assert.equal(x.length,value.length)
    for(const [i,v] of x.entries()){
      const q=infer(decode(new Int8Array(Buffer.from(v,'base64'))))
      check(q.logits,logits[i])
      worst=Math.max(worst,Math.abs(q.value-value[i]))
      count++
    }
  }
  assert.ok(count>0&&worst<2e-5)
  return {count,worst}
}
export function fitted(stage,method,n,variant='both',margin=.045){
  const raw=readFileSync(file('runs/s7/gust-'+stage+'-manifest.json'))
  const expected=createHash('sha256').update(raw).digest('hex')
  const nets=Array.from({length:n},(_,i)=>{
    const q=read('runs/s7/gust-'+[stage,variant,method,i].join('-')+'.json')
    assert.equal(q.manifest,expected)
    assert.deepEqual([q.stage,q.method,q.variant,q.seed],[stage,method,variant,1729900000+i])
    parity(q)
    return q.net
  })
  return {stride:56,nets,margin}
}
const fixed=constant=>({stride:56,constant})
const study=(seed,n,bench,conditions,limit=1500)=>({seed,n,bench,conditions,limit})
const seen=['burst','jitter'],newModes=['gust','wake','crest','haze']
export const studies={
  screen:study(1725010000,2,rivals(focus,1728400000),seen,1120),
  pilot:study(1725050000,3,rivals(focus,1728500000),[...seen,'gust','wake']),
  anatomy:study(1725600000,8,rivals([...focus,...extra],1728950000,2),[...seen,'fog','storm',...newModes]),
  trial:study(1725700000,1,rivals(['Triplet','Twin'],1728960000),['burst','wake'],520),
  dev:study(1725100000,5,rivals([...focus,...extra],1728600000),[...seen,'fog','storm']),
  shift:study(1725200000,8,rivals([...focus,...extra],1728700000,2),newModes),
  other:study(1725300000,10,rivals(transfer,1728800000,3),[...seen,...newModes]),
  verify:study(1725400000,8,rivals([...focus,...extra],1728900000,2),[...seen,'fog','storm',...newModes])
}
export function panel(id,arms){
  assert.ok(Object.hasOwn(studies,id))
  const {pilot,stride}=config('pilot')
  return {kind:'evaluation',...studies[id],pilot,stride,players:{Pilot:fixed(0),...arms}}
}
export function models(stage,n){
  return alternatives(stage,fitted(stage,'mc',n),fitted(stage,'retrace',n))
}
export function alternatives(stage,MC,DoubleQ){
  const original={Align:fixed(1),MC,DoubleQ,Cautious:{...DoubleQ,margin:.16}}
  if(stage==='pilot'||stage==='smoke')return original
  return {...original,Residual:{...DoubleQ,fallback:1},ResidualMC:{...MC,fallback:1},
    Greedy:{...DoubleQ,margin:0}}
}
if(import.meta.main){
  const [op,id,stage='pilot',n='2']=process.argv.slice(2)
  const tag='runs/s7/gust-test-'+stage+'-'+id
  const c=panel(id,models(stage,+n))
  console.log(id,plan(c).length*Object.keys(c.players).length)
  const q=op==='run'?await evaluate(c,tag+'.json'):read(tag+'.json')
  const report=compare(c,q)
  for(const [after,r] of Object.entries(report)){
    brief({after,base:'Pilot',...r})
    console.log(r.active,r.overrides,r.visits)
  }
  save(tag+'-report.json',report)
}
