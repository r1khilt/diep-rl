import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {combine,cases,path} from '../season7/azimuth/away.js'
import {tasks} from '../season7/polar/away.js'

test('Alternate-frame siblings shut off both Azimuth responses on exactly the same turns',()=>{
  const used=new Set()
  for(const id of Object.keys(cases)){
    const starts=tasks(cases[id]).filter(r=>r.seat===0&&r.condition==='native')
    for(const t of starts){
      assert.ok(!used.has(t.seed)&&t.seed>=2007279000&&t.seed<2007280000)
      used.add(t.seed)
    }
  }
  for(const id of ['trial','mirror']){
    const keys=['HeliosPress','Linear','Azimuth']
    for(const mode of ['native','settled']){
      const {games}=combine(id,mode,keys)
      assert.deepEqual(games.Linear,games.Azimuth)
      const wdl=rows=>[1,0,-1].map(v=>rows.filter(q=>q.result===v).length)
      assert.deepEqual(wdl(games.Linear),id==='trial'?[34,14,48]:[179,7,38])
      assert.deepEqual(wdl(games.HeliosPress),id==='trial'?[79,11,6]:[159,29,36])
    }
    assert.throws(()=>combine(id,'native',keys,k=>{
      const q=read(path(id,k))
      if(k==='Linear')for(const row of q.records[k].slice(0,4))row[3]='0000000000000000'
      return q
    }))
  }
})
