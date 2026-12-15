// Each four-game block keeps the same seed in both seats against both
// Streamliners. Recompute paired changes from the raw development logs.
import assert from 'node:assert/strict'
import {read,save} from '../../../season6/common.js'
import {interval} from '../../stats.js'
const path='season7/riptide/stream/results.json'
const tally=rows=>[1,-1,0].map(k=>rows.filter(r=>r.result===k).length)
function summarize(seed){
  const {runs}=read('runs/s7/riptide-stream-'+seed+'.json')
  const rows=runs.Squall.rows
  const list=k=>[...new Set(rows.map(r=>r[k]))]
  const modes=list('mode'),maps=list('map'),enemies=list('enemy')
  const n=rows.length/(modes.length*maps.length*enemies.length*2)
  assert.ok(Number.isInteger(n))
  let j=0,k=seed
  for(const mode of modes)for(const map of maps)for(let i=0;i<n;i++,k++)
    for(const enemy of enemies)for(const seat of [0,1]){
      const r=rows[j++]
      assert.deepEqual([r.seed,r.seat,r.enemy,r.map,r.mode],[k,seat,enemy,map,mode])
    }
  const records={}
  for(const [id,v] of Object.entries(runs)){
    const a=v.rows
    const record=records[id]={all:tally(a)}
    if(id!=='Squall'){
      const diff=interval(a,rows)
      record.change=[diff.mean,diff.lo,diff.hi].map(n=>+n.toFixed(6))
      record.changed=a.filter((r,i)=>r.ticks!==rows[i].ticks||r.result!==rows[i].result||r.hp.some((x,j)=>x!==rows[i].hp[j])).length
    }
    for(const name of enemies)record[name]=tally(a.filter(r=>r.enemy===name))
  }
  return {seed,n,modes,maps,enemies,records}
}
if(process.argv[2]==='publish'){
  const seeds=process.argv.slice(3).map(Number)
  assert.ok(seeds.length&&seeds.every(n=>Number.isInteger(n)&&n>=1902800000&&n<1902850000))
  save(path,seeds.map(summarize))
}else for(const row of read(path)){
  const {seed,n,modes,maps,enemies,records}=row
  if(process.argv[2]==='commands'){
    console.log('node season7/riptide/stream/screen.js',seed,n,Object.keys(records).join(','),modes.join(','),maps.join(','),enemies.join(','))
  }else {
    assert.deepEqual(summarize(seed),row)
    console.log('Verified',seed,n*2*modes.length*maps.length*enemies.length*Object.keys(records).length)
  }
}
