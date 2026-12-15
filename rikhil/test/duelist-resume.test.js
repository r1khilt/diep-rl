import assert from 'node:assert/strict'
import test from 'node:test'
import {stream} from '../season7/duelist/resume.js'
import {width} from '../season7/duelist/index.js'

const c={seed:873000000,batch:4,starts:12,rivals:{A:{},B:{}},modes:['standard','open'],
  alternatives:3,codes:[1,2,3,4,5,6],limit:1500}
function make(){
  const {draw,hash}=stream(c),rows=[]
  for(let i=0;i<8;i++){
    const outcomes=Object.fromEntries(draw().map(k=>[k,k%3-1]))
    for(const seat of [0,1])if(i!==5||seat!==0)rows.push({seat,seed:c.seed+i,
      enemy:i%2?'B':'A',mode:c.modes[(i>>1)%2],outcomes,t:81,x:Array(width).fill(0)})
  }
  return {seed:c.seed,done:8,hash,rows,skipped:1,usage:{jobs:64,ticks:33050,ms:1450}}
}
test('Resuming a paired decision run consumes the original draws even after skipped decisions',()=>{
  const full=stream(c),prior=make(),resumed=stream(c,prior)
  for(let i=0;i<prior.done;i++)full.draw()
  for(let i=prior.done;i<c.starts;i++)assert.deepEqual(full.draw(),resumed.draw())
  assert.deepEqual(prior.rows,resumed.rows)
  assert.equal(resumed.previous.usage.jobs,64)
  delete prior.hash
  assert.deepEqual(stream(c,prior).rows,prior.rows)
})

test('Only complete, ordered batches and valid counterfactual labels resume',()=>{
  for(const edit of [q=>q.done--,q=>q.rows.reverse(),q=>q.rows[1].enemy='B',
    q=>q.rows[0].outcomes[0]=2,q=>q.usage.jobs--,q=>q.hash='unknown',q=>q.skipped--]){
    const x=make()
    edit(x)
    assert.throws(()=>stream(c,x))
  }
})
