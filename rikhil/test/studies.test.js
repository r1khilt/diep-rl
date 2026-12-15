import {readStudies} from '../season7/catalog.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {score,breakdown} from '../dashboard/study-score.js'
import {buildStudies,compact} from '../season7/studies.js'
import {read} from '../season6/common.js'
import {digest} from '../season7/matched.js'
import {panels,analyze} from '../season7/kitehawk/transfer.js'
import {report as haven} from '../season7/sirocco/release.js'
import {check} from '../season7/polar/bench.js'
const studies=readStudies()
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,a+' vs '+b)
function checkDelta(study,delta){
  const r=score(study,study.after,study.base)
  for(const key of ['mean','lo','hi'])near(key==='mean'?r.delta:r[key],delta[key])
  assert.equal(r.starts,delta.starts)
}

test('Comparison page reconstructs exactly from the committed game records',()=>{
  assert.equal(digest(buildStudies()),digest(studies))
  const all=new Set()
  // The two sibling camera protocols deliberately replay the same layouts.
  // Check every shared seed and seat count against its native counterpart.
  const replays={arcrepeatsettled:'arcrepeatnative',arcsiblingsettled:'arcsiblingnative',arcothersettled:'arcothernative',rapidsettled:'rapidnative',crossedsettled:'crossednative'}
  for(const k of ['scout','flight','sibling','evolved','mirrors','expanded','quill'])
    replays['gannet'+k+'settled']='gannet'+k+'native'
  for(const k of ['nativeprobe','repeat','refine','course'])
    replays['plover'+k+'settled']='plover'+k+'native'
  replays.aurigafieldsettled='aurigafieldnative'
  replays.aurigarivalssettled='aurigarivalsnative'
  replays.strandchallengesettled='strandchallengenative'
  replays.strandrostersettled='strandrosternative'
  replays.heliostrialsettled='heliostrialnative'
  replays.heliosfieldsettled='heliosfieldnative'
  replays.heliosleaguesettled='heliosleaguenative'
  replays.junotrialsettled='junotrialnative'
  replays.junoreplaysettled='junoreplaynative'
  replays.heliosduelsettled='heliosduelnative'
  for(const id of ['azimuthtrial','azimuthmirror','parheliontest','parhelionextended'])replays[id+'settled']=id+'native'
  for(const [id,s] of Object.entries(studies)){
    assert.ok(s.n>=2)
    if(Object.hasOwn(replays,id)){
      const primary=studies[replays[id]]
      assert.deepEqual(s.players,primary.players)
      assert.equal(s.n,primary.n)
      const layouts=q=>q.cells.map(({enemy,seed,step=1})=>[enemy,seed,step])
      assert.deepEqual(layouts(s),layouts(primary))
      assert.ok(s.cells.every(c=>c.condition==='settled'))
      assert.ok(primary.cells.every(c=>c.condition==='native'))
      continue
    }
    for(const c of s.cells)for(let j=0;j<s.n;j++){
      const seed=c.seed+j*(c.step??1)
      assert.ok(!all.has(seed))
      all.add(seed)
    }
  }
})

test('Browser scorer reproduces paired intervals across multiple protocols',()=>{
  checkDelta(studies.haven2,haven().whole.delta)
  for(const [k,id] of Object.entries({windrose:'full',mirrors:'mirror',variants:'variants'}))
    checkDelta(studies[k],read('dashboard/s7-windrose.json')[id].whole.delta)
  checkDelta(studies.selector,read('dashboard/s7-windrose.json').mixed.renewal.whole.delta)
  for(const id of ['pilot','scale','repeat'])
    checkDelta(studies['tiller'+id],read('season7/tiller/'+id+'.json').delta)
  const q=read('dashboard/s7-halyard.json')
  for(const key of ['main','shift','repeat'])
    checkDelta(studies['depth'+key],q.tests[key].summary.GRU.compared)
  for(const [k,id] of [['transfer','kitehawk'],['general','factory']]){
    const p=analyze(k,read('season7/kitehawk/'+k+'.json'))
    checkDelta(studies[id],p.whole.delta)
    if(k==='general'){
      assert.equal(p.whole.after.w,3932)
      assert.equal(p.whole.starts,2304)
      assert.equal(Object.keys(p.classes).length,48)
    }
  }
})

test('Wins and losses reverse when the baseline changes, respecting seats and cells',()=>{
  for(const s of Object.values(studies)){
    const a=s.after,b=s.base
    for(const filter of [{},{condition:s.cells[0].condition},{enemy:s.cells[0].enemy,condition:s.cells[0].condition}]){
      const x=score(s,a,b,filter,0),y=score(s,b,a,filter,0)
      near(x.delta,-y.delta)
      near((x.seats[0][0]+x.seats[1][0])/2,x.av)
      assert.equal(x.positive,y.negative)
      assert.deepEqual(x.after,y.base)
      for(let i=0;i<3;i++)for(let j=0;j<3;j++)assert.equal(x.grid[i][j],y.grid[j][i])
      assert.equal(x.grid.flat().reduce((s,t)=>s+t,0),2*x.starts)
    }
    const total=score(s,a,b,{},0)
    for(const axis of ['condition','enemy']){
      const list=breakdown(s,a,b,{},axis)
      near(list.reduce((sum,r)=>sum+r.starts*r.delta,0)/total.starts,total.delta)
    }
  }
})

test('Malformed games, impossible filters and off-by-one seat alignment fail closed',()=>{
  const s=studies.kitehawk
  assert.throws(()=>score(s,s.after,s.after))
  assert.throws(()=>score(s,s.after,s.base,{enemy:'Unknown'}))
  const broken=structuredClone(s)
  broken.cells[0].values[0]='LW'
  assert.throws(()=>score(broken,s.after,s.base))
  const c=panels.transfer,g=check(c,read('season7/kitehawk/transfer.json'))
  g.Gate[0].seat=1
  assert.throws(()=>compact(c,g))
})
