import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {bundled,evaluate} from '../season7/frontier/report.js'
import {unpack,families,weights} from '../season7/frontier/panel.js'
import {bootstrap,sample,compare} from '../season7/frontier/inference.js'
import {population,payoff} from '../season7/frontier/population.js'

const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,a+' differs from '+b)
function synthetic(){
  const ids=['A','B','C']
  const pair=(id,enemy,value)=>({id,enemy,records:[0,1].map(()=>Array(8).fill(value))})
  return {n:4,starts:[18,30,31,55],seed:122,ids,tanks:{A:'tank',B:'other',C:'other'},
    pairs:[pair('A','B',1),pair('B','C',1),pair('C','A',1)]}
}
test('Each reverse record changes both seat and sign, rejecting malformed archives',()=>{
  const q=synthetic()
  q.pairs[0].records[0]=[1,0,0,-1,1,-1,0,0]
  const p=unpack(q)
  assert.deepEqual(p.data[0][1][0],[0,-1,1,0,1,-1,0,0])
  for(const mutate of [
    z=>z.pairs.pop(),z=>z.pairs[2]=z.pairs[1],z=>z.starts[0]=z.starts[1],
    z=>z.pairs[0].records[0][0]=2,z=>z.pairs[0].records[1].pop(),z=>z.pairs[0].enemy='A'
  ]){
    const bad=synthetic()
    mutate(bad)
    assert.throws(()=>unpack(bad))
  }
})

test('A cyclic zero-sum game needs all three pilots, including in held-out partitions',()=>{
  const p=unpack(synthetic()),f=families(p),q=population(p,f,2,60)
  assert.deepEqual(payoff(p,f.unique,0),[[0,.5,-.5],[-.5,0,.5],[.5,-.5,0]])
  for(const id of p.ids){
    close(q.mix[id],1/3)
    close(q.pure[id].score,1)
  }
  close(q.crossfit.fixedReply.score,.5)
  close(q.exploitability,0)
  close(q.cycle.share,1)
  assert.equal(q.cycle.count,1)
})

test('Direct games do not leak into the comparison against common opponents',()=>{
  const p=unpack(synthetic()),f=families(p)
  const r=compare(p,f,2,0,1,bootstrap(4,677,200))
  assert.deepEqual(r.opponents,['C'])
  assert.equal(r.direct.mean,1)
  assert.equal(r.league.delta.mean,-1)
  assert.equal(r.league.risk.mean,-3)
  assert.equal(r.league.losses.mean,1)
  assert.equal(r.league.wins.mean,-1)
})

test('House points, loss diagnostics and confidence intervals preserve correlated seats and controls',()=>{
  const q=synthetic(),r=q.pairs[0].records
  r[0]=[1,-1,0,0,1,1,-1,-1]
  r[1]=r[0].map(v=>-v||0)
  const p=unpack(q),g=sample(p,0,0,[1],'class')
  assert.deepEqual(Array.from(g.points),[.5,.5,1,0])
  assert.deepEqual(Array.from(g.risk),[-.5,0,1,-2])
  const both=sample(p,2,0,[1],'league')
  assert.deepEqual(bootstrap(4,3).interval(both.points),{mean:.5,lo:.5,hi:.5})
})

test('Each represented opponent class receives equal mass, optionally split over clusters',()=>{
  const p={classes:['a','a','a','b']},field=[0,1,2,3]
  assert.deepEqual(weights(p,field,'league'),[.25,.25,.25,.25])
  assert.deepEqual(weights(p,field,'class'),[1/6,1/6,1/6,.5])
  assert.deepEqual(weights(p,field,'class',[0,0,1,2]),[.125,.125,.25,.5])
  close(weights(p,field,'balanced')[3],.375)
})

test('Native archive aliases and correlated groups survive orientation changes',()=>{
  const x=bundled().native,p=unpack(x),f=families(p)
  assert.deepEqual(f.aliases,[{members:['Kestrel','Pulse'],minimum:1}])
  assert.equal(f.unique.length,15)
  assert.ok(f.clusters.every(g=>g.minimum>=.9))
  assert.deepEqual(f.clusters.map(g=>[...g.members].sort()),[['Bolt','Dance'],['Cross','Kestrel','Rook']])
  for(const pair of x.pairs){
    ;[pair.id,pair.enemy]=[pair.enemy,pair.id]
    pair.records=pair.records.map(g=>g.map((_,k)=>-g[k^1]||0))
  }
  assert.deepEqual(unpack(x),p)
  x.pairs[0].records[0][0]*=-1
  assert.throws(()=>unpack(x),/totals/)
})

test('Saved results reconstruct from the compact dashboard without running the game',()=>{
  const source=bundled()
  const q=evaluate(source)
  const saved=JSON.parse(readFileSync(new URL('../season7/frontier/results.json',import.meta.url)))
  assert.deepEqual(q,saved)
  assert.equal(q.starts,24)
  for(const [id,t] of Object.entries(q.panels)){
    const fit=t.population
    assert.equal(new Set(fit.crossfit.folds.flatMap(f=>f.hold)).size,q.starts)
    assert.equal(fit.crossfit.folds.flatMap(f=>f.hold).length,q.starts)
    close(Object.values(fit.mix).reduce((a,b)=>a+b,0),1)
    close(fit.exploitability,0)
    for(const [name,s] of Object.entries(t.standings)){
      if(id!=='combined')close(s.raw,source.native.score[name][id].points)
      assert.equal(s.opponents,14)
    }
    for(const c of Object.values(t.paired)){
      assert.equal(c.opponents.length,13)
      assert.equal(c.classCount,new Set(c.opponents.map(name=>source.native.tanks[name])).size)
      assert.ok(!c.opponents.includes(q.reference))
      assert.ok(!c.opponents.includes('Pulse'))
      close(c.balanced.delta.mean,(c.classes.delta.mean+c.league.delta.mean)/2)
      assert.ok(c.balanced.simultaneous.lo<=c.balanced.delta.mean)
    }
  }
})
