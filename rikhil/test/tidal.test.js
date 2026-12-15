import {test} from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {Tidal,Strict,Ribbon} from '../season7/clash/tidal.js'
import {Apex,Harbor} from '../season7/clash/apex.js'
import {Helm,rivals,bank,early,core} from '../season7/clash/recipe.js'
import {duel} from '../season6/duel.js'
import {job} from '../season7/league.js'
test('The combined policies differ from the individual specialists only by their declared gates',()=>{
  assert.deepEqual(read('models/tidal.json'),Tidal)
  assert.deepEqual(read('models/apex.json'),Apex)
  assert.deepEqual(Tidal,{...Ribbon,harbor:{...Harbor.harbor,onTimeOnly:true}})
  assert.deepEqual(Apex,{...Helm,harbor:Harbor.harbor})
  assert.deepEqual({...Strict,ripple:Ribbon.ripple,swell:Ribbon.swell},Tidal)
  assert.deepEqual(Object.keys(bank),early)
  assert.equal(Object.keys(rivals).length,20)
})
test('Combined controls retain their individual actions under matching camera conditions',()=>{
  for(const [enemy,reference,mode] of [[rivals.Helm,Ribbon,'arrival'],[core.Kestrel,Ribbon,'standard'],
    [rivals.Citadel,Strict,'standard'],[rivals.Formation,Ribbon,'arrival']]){
    const run=p=>duel({...job(p,enemy,636900001,0,mode,370),stride:12})
    assert.deepEqual(run(Tidal),run(reference))
  }
})
