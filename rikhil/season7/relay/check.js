// Validate the exact first-change trajectory for each pilot seat.
import assert from 'node:assert/strict'
import {WIDTH,FEATURES,DIM} from '../memory/observe.js'
import {offers} from './index.js'

export function validate(rows,history,c){
  assert.ok(Array.isArray(history)&&history.length<=offers)
  assert.equal(rows.length,1+history.length)
  let last=-Infinity
  for(const [i,[t,encoded]] of history.entries()){
    assert.ok(Number.isSafeInteger(t)&&t>=c.router.trim.warm&&t>=last+c.router.trim.stride)
    assert.ok(t<rows[0][1]&&t<rows[i+1][1])
    last=t
    const bytes=Buffer.from(encoded,'base64')
    assert.equal(bytes.toString('base64'),encoded)
    assert.ok(bytes.length>=FEATURES&&bytes.length<=WIDTH&&(bytes.length-FEATURES)%DIM===0)
    for(let j=0;j<bytes.length;j++){
      assert.ok(Math.abs(bytes.readInt8(j))<=120)
      if(j>=FEATURES&&(j-FEATURES)%DIM===0)assert.equal(bytes[j],60)
    }
    assert.equal(bytes[4],Math.min(120,Math.round(t/12)))
    const actions=[...bytes.slice(29,40)]
    assert.ok(actions[0]===0&&actions.every(x=>x===60||x===0))
    assert.equal(actions.filter(x=>x===60).length,1)
    assert.equal(bytes[24],Math.round(60*c.pilot.build.stats[4]/7))
  }
}
