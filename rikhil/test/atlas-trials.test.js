import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {read} from '../season6/common.js'
import {config,dir,stages} from '../season7/atlas/trials/plan.js'
import {analyze,compress} from '../season7/atlas/trials/report.js'

test('Atlas trials freeze the original pilots and published incumbent',()=>{
  const {players}=config(),{variants,bank}=read('season7/recipes/atlas.json')
  assert.deepEqual(players.atlas00,read('models/atlas.json'))
  for(const i of [0,1,2,8]){
    const id='atlas0'+i,{brain,...pilot}=players[id],spec=variants[i]
    assert.deepEqual(pilot,bank[spec.start])
    assert.deepEqual(pilot,players[id+'-base'])
    for(const k of ['version','hidden','stride'])assert.equal(brain[k],spec[k])
    assert.equal(brain.explore,undefined)
    assert.ok(brain.weights.length>0&&brain.weights.every(Number.isFinite))
  }
  assert.ok(stages.pilot[0]+40000+stages.pilot[1]<stages.confirm[0])
})
for(const stage of ['pilot','confirm']){
  if(stage==='confirm'&&!existsSync(dir+'confirm.json'))continue
  test('reconstruct Atlas '+stage+' from every seat and start',()=>{
    const data=read(dir+stage+'.json')
    assert.deepEqual(analyze(data),data.summary)
    const {meta,codes,usage}=data
    const raw={...meta,usage,rows:[]}
    for(const id of meta.ids){
      let pos=0
      for(const [j,m] of meta.modes.entries())for(const enemy of meta.rivals){
        const rows=Array.from({length:meta.n*2},(_,i)=>({
          condition:m,seed:meta.seed+10000*j+Math.floor(i/2),seat:i%2,
          result:'LDW'.indexOf(codes[id][pos++])-1
        }))
        raw.rows.push({id,m,enemy,rows})
      }
    }
    assert.deepEqual(compress(stage,raw,config()).codes,codes)
    raw.rows[0].rows[1].seat=0
    assert.throws(()=>compress(stage,raw,config()))
    codes.atlas08=codes.atlas08.slice(1)
    assert.throws(()=>analyze(data))
  })
}
