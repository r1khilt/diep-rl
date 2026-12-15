import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {check} from '../polar/bench.js'
import {table} from '../polar/paired.js'
import {verify as verifyArc} from '../arc/release.js'
import {verified as verifyDual} from '../gyre/release.js'
import {Raw} from '../luff/large.js'
import {Vortex,combine} from './recipe.js'
import {panels} from './fusion.js'
import {combine as away} from './away.js'

export function audit(){
  const {luff,...inner}=Vortex.pilot
  assert.deepEqual(inner,verifyDual())
  assert.deepEqual(luff,{...Raw.luff,preserveMirror:true})
  assert.deepEqual(Vortex.arc,verifyArc().arc)
  assert.deepEqual(Vortex,combine(read('models/dual5.json'),Raw))
  const spec=panels.combined
  const primary=check(spec,read('season7/gannet/combined.json'))
  const other=away('sibling','native',['Rapid5','Pair','Neural','Vortex'])
  assert.deepEqual(other.spec.players.Vortex,spec.players.Vortex)
  assert.deepEqual(spec.players.Vortex,Vortex)
  function compare({spec,games},byClass){
    return table(games.Vortex,games.Rapid5,spec.seed,byClass)
  }
  return {hash:digest(Vortex),primary:compare({spec,games:primary},false),
    native:compare(other,false),byClass:compare(other,true)}
}
if(import.meta.main){
  const op=process.argv[2]??'verify'
  assert.ok(['verify','export'].includes(op))
  const result=audit(),dest='models/vortex.json'
  if(op==='export')save(dest,Vortex)
  assert.equal(digest(read(dest)),result.hash)
  console.log('Vortex',result.hash)
  for(const k of ['primary','native','byClass']){
    const {base,after,delta}=result[k]
    console.log(k,base,after,delta)
  }
}
