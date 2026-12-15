import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {read} from '../season6/common.js'
import {digest} from '../season7/matched.js'
import {check,match,plan} from '../season7/polar/bench.js'
import {table} from '../season7/polar/paired.js'
import {bench,conditions} from '../season7/gyre/recipe.js'
import {Variable} from '../season7/sirocco/extension.js'
import {specialist} from '../season7/gyre/genome.js'
import {spec} from '../season7/gyre/selection.js'
import {Dual5,Dual7,qualified,panels} from '../season7/gyre/paired.js'
import {verified} from '../season7/gyre/release.js'

test('Dual 5 deploys the actual two-tick qualifier inside the original camera switch',()=>{
  assert.equal(qualified.id,'Fixed0')
  const q=read('season7/gyre/trainhalf.json'),c=spec('trainhalf')
  const {Fixed0,Windrose}=check(c,q)
  const r=table(Fixed0,Windrose,c.seed,false)
  assert.deepEqual([r.after.w,r.after.l,r.after.d],[679,250,31])
  assert.ok(r.delta.lo>.14&&r.delta.hi<.20)
  const reference=specialist(bench.Windrose,qualified.gene)
  assert.deepEqual(specialist(Variable,qualified.gene),reference)
  assert.deepEqual(Dual5.ballast.pilot.prismarc.experts.Gyrehalf,reference)
  assert.deepEqual(Dual7.prismarc.experts.Gyrehalf,reference)
  assert.deepEqual(verified(),read('models/dual5.json'))
  assert.equal(digest(Dual5),'37f3c570339f943a09c997e99d4498264e012257b0c7895af66f7f944d33dfc4')
})

test('Dual 5 transfer retains both seats at both speeds and uses disjoint starts',()=>{
  const c=panels.halves,q=read('season7/gyre/halves.json'),g=check(c,q)
  const r=table(g.Dual5,g.Rapid5,c.seed,false)
  assert.deepEqual(r.grid,[[5,8,16],[11,33,53],[4,8,22]])
  assert.equal(r.starts,80)
  const seen=new Set()
  for(const [k,p] of Object.entries(panels)){
    if(k!=='pairedcontrol')assert.deepEqual(p.conditions,conditions.half)
    for(const g of plan(p))if(!g.seat){
      assert.ok(!seen.has(g.seed))
      seen.add(g.seed)
    }
  }
  for(const seat of [0,1])for(const speed of [5,7]){
    const id='Dual'+speed,control='Rapid'+speed
    const i=g[id].findIndex((r,j)=>r.seat===seat&&r.result!==g[control][j].result)
    assert.ok(i>=0)
    assert.deepEqual(match(c,g[id][i],id),q.records[id][i])
  }
})

test('The command-line sampled replay matches the archived timing and adjudication',()=>{
  const cmd=['season6/play.js','1768100022','Haven2','sampled','0','60']
  for(const [id,seconds,expected] of [['Dual5',46.76,'First'],['Rapid5',50.64,'Second']]){
    const s=execFileSync(process.execPath,[...cmd,id],{encoding:'utf8'})
    assert.ok(s.includes(id+' in seat 1 · '+seconds+' s'))
    assert.ok(s.includes(expected+' player won'))
  }
})
