import test from 'node:test'
import assert from 'node:assert/strict'
import {interval} from '../season7/stats.js'
import {read} from '../season6/common.js'
import {expand} from '../season7/ripple/report.js'

test('Paired differences agree with signed integer totals across record orders and panel sizes',()=>{
  for(const [file,expected] of [['native-results',-6/96],['native-large',7/384]]){
    const q=read('season7/veto/'+file+'.json')
    const a=expand(q,'Learned'),b=expand(q,'Ribbon')
    for(const [x,y] of [[a,b],[a,b.toReversed()],[a.toReversed(),b]]){
      const ref=interval(x,y,200)
      assert.equal(ref.starts,4*q.n)
      assert.equal(ref.mean,expected)
      assert.equal(interval(y,x,200).mean,-expected)
    }
  }
})

test('Invalid comparison scores and mismatched mode-only records are rejected',()=>{
  const r={result:0,seed:43,seat:1,enemy:'Duelist',mode:'arena'}
  assert.throws(()=>interval([r],[{...r,result:2}]))
  assert.throws(()=>interval([r],[{...r,mode:'open'}]))
  const alt={...r,result:1,mode:'standard'}
  assert.deepEqual(interval([r,alt],[alt,r],100),{mean:0,lo:0,hi:0,starts:2})
})
