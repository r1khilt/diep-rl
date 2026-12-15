import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {check,match} from '../season7/polar/bench.js'
import {choose} from '../season7/foil/index.js'
import {scan,rows,spec,training,validate} from '../season7/foil/collect.js'
import {load,fit,held} from '../season7/foil/fit.js'
import {actors,compare,panels} from '../season7/foil/recipe.js'

test('Foil learns without the target pilot in each cross-validation fold',()=>{
  const data=rows(),model=load()
  assert.equal(data.length,2400)
  assert.equal(data.filter(q=>q.y!==0).length,545)
  assert.equal(new Set(data.map(r=>r.enemy)).size,12)
  assert.deepEqual(fit(data),model)
  assert.deepEqual(held(data),read('season7/foil/folds.json'))
  assert.deepEqual(model.Blind.coefficients.slice(0,4),[0,0,0,0])
  const {games}=compare()
  assert.deepEqual(games.Gyre5,training.Gyre5)
  assert.deepEqual(games.Base5,training.Base5)
  for(const [k,points] of Object.entries({Speed:1225.5,Blind:1218.5,Linear:1230,Forest:1228})){
    const g=games['Fold'+k]
    assert.equal(g.reduce((s,q)=>s+(q.result+1)/2,0),points)
    for(const [i,r] of g.entries())assert.ok(r===training.Base5[i]||r===training.Gyre5[i])
  }
})

test('The fitted controller takes the measured branch, including duration and both health values',()=>{
  const data=rows(),model=load().Linear,frozen=read('season7/gyre/gearpool.json')
  const live={...spec,players:{Linear:actors.Linear}}
  for(const seat of [0,1])for(const take of [false,true]){
    const i=data.findIndex(r=>r.y!==0&&r.seat===seat&&choose(model,r.x)===take)
    assert.ok(i>=0)
    const {x,at}=data[i]
    for(const k of ['Base5','Gyre5'])assert.deepEqual(scan(i,k),{x,at})
    const k=take?'Gyre5':'Base5'
    assert.deepEqual(match(live,training[k][i],'Linear'),frozen.records[k][i])
  }
})

test('Foil rejects a stale feature archive and new pilot trials are separate from fit labels',()=>{
  const archive=read('season7/foil/prefix.json')
  assert.throws(()=>validate({...archive,results:''}))
  archive.frames[0].at=training.Base5[0].ticks
  assert.throws(()=>validate(archive))
  const c=panels.first,q=read('season7/foil/first.json')
  const g=check(c,q)
  assert.equal(q.usage.jobs,288)
  assert.ok(g.Linear.every((r,i)=>['Base5','Gyre5'].some(k=>
    JSON.stringify(q.records[k][i])===JSON.stringify(q.records.Linear[i]))))
  for(const w of Object.values(c.bench))for(const v of Object.values(spec.bench))assert.notDeepEqual(w,v)
})
