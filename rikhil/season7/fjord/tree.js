import assert from 'node:assert/strict'
import {WIDTH,FEATURES,DIM} from '../memory/observe.js'
import {length,labels} from './index.js'

// Start each continuation from tick zero. Collapse a suffix only when
// its decision never occurred. Every stored row is one physical simulation.
export function enumerate(play){
  const first=play([0,0])
  if(!first.history.length)return {history:[],rows:[first.row]}
  const root=first.history[0],history=[root],rows=[]
  for(let i=0;i<labels.length;i++){
    const q=i?play([i,0]):first
    assert.deepEqual(q.history[0],root)
    assert.ok(q.history.length<=2)
    rows.push(q.row)
    history.push(q.history[1]??null)
    if(q.history.length===2)for(let j=1;j<labels.length;j++){
      const other=play([i,j])
      // Changing a future action cannot change any prior observation.
      assert.deepEqual(q.history,other.history)
      rows.push(other.row)
    }
  }
  return {history,rows}
}
export function paths({history,rows}){
  if(!history.length){
    assert.equal(rows.length,1)
    return Array.from({length:3},()=>Array(3).fill(0))
  }
  let at=0
  const pos=labels.map((_,i)=>history[i+1]?[at++,at++,at++]:Array(3).fill(at++))
  assert.equal(at,rows.length)
  return pos
}
export function validate(rows,history,c){
  assert.ok(Array.isArray(history)&&[0,4].includes(history.length))
  const ix=paths({history,rows})
  if(!history.length)return
  assert.ok(history[0])
  for(const [h,item] of history.entries()){
    if(h&&item===null)continue
    assert.equal(item.length,2)
    const [t,xs]=item,stage=+!!h,choice=h?h-1:0
    assert.ok(Number.isSafeInteger(t)&&t>=c.router.times[stage]&&t<c.limit)
    if(h)assert.ok(t>=history[0][0]+64)
    for(const i of h?ix[choice]:ix.flat())assert.ok(rows[i][1]>t)
    assert.ok(xs.length>=1&&xs.length<=length)
    for(const [j,x] of xs.entries()){
      const b=Buffer.from(x,'base64')
      assert.equal(b.toString('base64'),x)
      assert.ok(b.length>=FEATURES&&b.length<=WIDTH&&(b.length-FEATURES)%DIM===0)
      for(let i=0;i<b.length;i++){
        assert.ok(Math.abs(b.readInt8(i))<=120)
        if(i>=FEATURES&&(i-FEATURES)%DIM===0)assert.equal(b[i],60)
      }
      assert.equal(b[28],stage*60)
      assert.deepEqual([...b.slice(29,32)],labels.map((_,i)=>+(choice===i)*60))
      if(j===xs.length-1)assert.equal(b[3],Math.min(120,Math.round(60*(t/720))))
    }
  }
}
