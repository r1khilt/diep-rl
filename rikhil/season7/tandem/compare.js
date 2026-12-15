// The pilot and larger models act on the same saved prefixes. Never count a
// second game for changing the reader of a continuation table.
import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {dataset,score} from './evaluate.js'
import {path} from './archive.js'

export const variants={both:'Both',mlp:'Scalar',attention:'Objects',gru:'Memory'}
export function compare(stage='transfer'){
  const original=dataset(stage)
  const packet=read('season7/tandem/'+stage+'.json')
  const players={...original.players}
  let manifest
  for(const [v,name] of Object.entries(variants)){
    const fit=read(path('train',v))
    if(manifest)assert.deepEqual(fit.manifest,manifest)
    manifest=fit.manifest
    const c=dataset(stage,'train',v)
    for(const k of ['Paired','Centered','Raw','Margin','Conservative'])
      players[name+k]=c.players[k]
  }
  const spec={...original,players}
  const {rows,counts}=score(spec,packet)
  return {spec,games:rows,step:Object.keys(spec.bench).length*spec.conditions.length,counts}
}
if(import.meta.main){
  const {table}=await import('../polar/paired.js')
  const {spec,games}=compare(process.argv[2])
  for(const [k,r] of Object.entries(games)){
    const {after:a,delta:d}=table(r,games.Pilot,spec.seed,false)
    console.log(k,a.w,a.l,a.d,...[a.mean,d.mean,d.lo,d.hi].map(x=>(100*x).toFixed(3)),
      r.filter(v=>v.code!==0).length,'changes')
  }
}
