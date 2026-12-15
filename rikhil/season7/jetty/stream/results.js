// Summarize paired development screens. Full camera and match traces stay local.
import assert from 'node:assert/strict'
import {read} from '../../../season6/common.js'
const screens=read('season7/jetty/stream/results.json')
const tally=rows=>[1,-1,0].map(x=>rows.filter(r=>r.result===x).length)
for(const {start,count,records} of screens){
  const file='runs/s7/jetty-stream-'+start+'.json'
  if(process.argv[2]==='commands'){
    console.log('node season7/jetty/stream/screen.js',start,count,Object.keys(records).join(','))
    continue
  }
  const {runs}=read(file)
  assert.deepEqual(Object.keys(records),Object.keys(runs))
  for(const [id,{rows}] of Object.entries(runs)){
    assert.equal(rows.length,count*4)
    for(const [i,r] of rows.entries()){
      assert.deepEqual([r.seed,r.seat,r.enemy,r.map,r.mode],
        [start+Math.floor(i/4),i%2,i%4<2?'Wild':'Flank','arena','combined'])
    }
    assert.deepEqual(records[id],[tally(rows),tally(rows.filter(r=>r.enemy==='Wild'))])
  }
  console.log('Verified',start,count*4*Object.keys(runs).length)
}
