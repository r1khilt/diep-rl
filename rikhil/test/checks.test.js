import {test} from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {interval} from '../season7/stats.js'
import {paired} from '../season7/transfer/stress-paired.js'

const {native:r,latency:t}=read('dashboard/s7-checks.json')
const check=(a,b)=>{for(const k of ['games','w','l','d','points'])assert.equal(a[k],b[k])}
function stats(rows){
  const n=rows.length,count=k=>rows.filter(g=>g.result===k).length
  const w=count(1),d=count(0),l=count(-1)
  assert.equal(w+l+d,n)
  return {games:n,w,l,d,points:(w+.5*d)/n}
}

test('Both round robin settings contain all common starts, pairs and seats',()=>{
  assert.equal(new Set(r.starts).size,r.n)
  assert.equal(r.pairs.length,r.ids.length*(r.ids.length-1)/2)
  assert.equal(new Set(r.pairs.map(p=>[p.id,p.enemy].sort().join('/'))).size,r.pairs.length)
  assert.equal(r.games,r.pairs.length*r.n*4)
  for(const id of r.ids){
    const assign=(pair,g)=>pair.records[g].map((result,i)=>({
      result:pair.id===id?result:-result,seed:r.starts[i>>1],seat:(i%2)^Number(pair.id!==id),
      condition:'native',enemy:pair.id===id?pair.enemy:pair.id}))
    const pairs=r.pairs.filter(x=>x.id===id||x.enemy===id)
    assert.equal(pairs.length,r.ids.length-1)
    const [a,b]=[0,1].map(i=>pairs.flatMap(p=>assign(p,i)))
    check(stats(a),r.score[id].native)
    check(stats(b),r.score[id].settled)
    assert.deepEqual(interval(b,a,4000,r.seed),r.score[id].delta)
  }
})
test('Each latency panel reproduces gains with all repeated uses of a seed kept together',()=>{
  let games=0
  for(const {records,panels} of Object.values(t.stats)){
    const rows=records.map(xs=>{
      let i=0
      const g=[]
      for(const condition of t.conditions)for(const enemy of t.rivals)for(let j=0;j<t.count;j++)for(const seat of [0,1])
        g.push({seed:t.seed+j,seat,enemy,condition,result:xs[i++]})
      assert.equal(xs.length,i)
      games+=i
      return g
    })
    for(const [enemy,metrics] of Object.entries(panels)){
      const [a,b]=rows.map(g=>g.filter(x=>enemy==='all'||x.enemy===enemy))
      check(stats(a),metrics[0]);check(stats(b),metrics[1])
      assert.deepEqual(paired(a,b),metrics[1].delta)
    }
  }
  assert.equal(games,t.games)
})
test('The archived native Pulse audit counts active choices and blocked aim overrides',()=>{
  const p=read('season7/pulse/native.json')
  assert.equal(p.matches,p.seeds.length*2*(r.ids.length-1))
  assert.equal(p.changed,0)
  assert.equal(p.gated.slice(7).reduce((s,x)=>s+x),p.delayed)
  assert.ok(p.delayed>0&&p.calls>p.delayed)
  assert.deepEqual(r.same,[672,672])
})
