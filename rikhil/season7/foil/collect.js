import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {check} from '../polar/bench.js'
import {digest} from '../matched.js'
import {panels} from '../gyre/cross.js'
import {game} from '../spindle/game.js'
import {fan} from '../prismarc/index.js'
import {options} from '../../season6/duel.js'
import {modes} from '../polar/bench.js'
import {features,names} from './index.js'
export const spec=panels.gearpool
const freeze=read('season7/gyre/gearpool.json')
const g=check(spec,freeze)
export const training={Base5:g.Base5,Gyre5:g.Gyre5}
const marker=Symbol('prefix complete')
// Only replay the common camera prefix of two measured continuations.
// Neither the result nor a post-decision frame is available to features().
export function scan(i,id='Base5'){
  const {seed,condition:mode,seat,enemy}=training[id][i],prefix=[],watch=fan()
  const side=options(seed,modes[mode].condition).side
  let first,v,prior
  try{
    const [r,t]=game(spec.players[id],spec.bench[enemy],{seed,seat,mode,enemy},spec.limit,f=>{
      if(!f?.alive||f.tick===prior)return
      if(prior!==undefined)assert.equal(f.tick,prior+1)
      prior=f.tick
      const age=f.tick-(first??=f.tick)
      if(watch(f)&&age>=24){
        v={at:f.tick,x:features(prefix,f,side)}
        throw marker
      }
      prefix.push(f)
      if(prefix.length>64)prefix.shift()
    })
    assert.deepEqual([r,t],freeze.records[id][i].slice(0,2))
    assert.deepEqual(freeze.records.Base5[i],freeze.records.Gyre5[i])
    return null
  }catch(e){
    if(e!==marker)throw e
    return v
  }
}
export function validate(p){
  assert.equal(p.source,digest(spec))
  assert.equal(p.results,digest(freeze.records))
  assert.equal(p.frames.length,g.Base5.length)
  return p.frames.map((v,i)=>{
    const base=g.Base5[i],alt=g.Gyre5[i]
    if(!v)assert.deepEqual(freeze.records.Base5[i],freeze.records.Gyre5[i])
    else{
      assert.ok(Number.isSafeInteger(v.at)&&v.at>=24&&v.at<Math.min(base.ticks,alt.ticks))
      assert.ok(v.x.length===names.length&&v.x.every(k=>Number.isSafeInteger(k)&&Math.abs(k)<=4000))
    }
    return {x:v?.x??null,at:v?.at??null,seed:base.seed,seat:base.seat,enemy:base.enemy,y:(alt.result-base.result)/2}
  })
}
const dest='season7/foil/prefix.json'
export const rows=()=>validate(read(dest))
if(import.meta.main){
  const [op='report']=process.argv.slice(2)
  assert.ok(['run','report','smoke'].includes(op))
  if(op==='smoke'){
    for(const i of [0,1,856,857,1934,1935])assert.deepEqual(scan(i),scan(i,'Gyre5'))
    console.log('matched on the first six prefixes')
  }else{
    if(op==='run'){
      const frames=[]
      for(let i=0;i<g.Base5.length;i++){
        const v=scan(i)
        assert.deepEqual(scan(i,'Gyre5'),v)
        frames.push(v)
        if(!(frames.length%120))console.log('paired histories',frames.length)
      }
      const p={source:digest(spec),results:digest(freeze.records),frames}
      validate(p)
      save(dest,p)
    }
    const data=rows()
    console.log('decisions',data.filter(q=>q.x).length,'different',data.filter(q=>q.y).length)
    for(const [k,v] of Object.entries(Object.groupBy(data,q=>q.x?.[1]?Math.round(q.x[0]*.007):'unknown'))){
      console.log(k,v.length,v.reduce((s,q)=>s+q.y,0))
    }
  }
}
