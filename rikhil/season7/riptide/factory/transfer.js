// Secondary check on older Factory pilots. Keep these starts apart from
// all settings trials and the primary Veer / Quay comparison.
import {read,save} from '../../../season6/common.js'
import {pairs,summarize} from '../../league.js'
import {withPool} from '../../../season4/pool.js'
import {interval} from '../../stats.js'
import {variants} from './screen.js'
import assert from 'node:assert/strict'
const Jetty=read('models/jetty.json'),Echo={...Jetty,riptide:{factory:variants.Echo}}
const rivals={Formation:read('season7/formation/local.json'),Citadel:read('season7/citadel/local.json')}
const modes=['open','standard','arena']
const seed=1902880000,n=16
const rows={},file='season7/riptide/factory/transfer.json'
const replay=process.argv[2]==='run'
const records=replay?{}:read(file)
const jobs=player=>modes.flatMap((mode,i)=>Object.entries(rivals).flatMap(([enemy,rival])=>
  pairs(player,rival,seed+100*i,n,mode,1500).map(job=>({...job,enemy}))))
if(replay)await withPool(async(play,usage)=>{
  for(const [id,player] of Object.entries({Jetty,Echo}))records[id]=(await play(jobs(player))).map(r=>r.result)
  console.log(usage)
},3)
for(const [id,actor] of Object.entries({Jetty,Echo})){
  const schedule=jobs(actor)
  assert.equal(records[id].length,schedule.length)
  rows[id]=schedule.map(({seat,seed,condition,enemy},i)=>({seat,seed,condition,enemy,result:records[id][i]}))
  for(const enemy of ['Both',...Object.keys(rivals)]){
    const filter=g=>enemy==='Both'||g.enemy===enemy
    const games=rows[id].filter(filter)
    const {w,l,d}=summarize(games)
    console.log(id,enemy,w,l,d,interval(games,rows.Jetty.filter(filter)))
  }
}
if(replay){
  save('runs/s7/riptide-factory-transfer.json',records)
  assert.deepEqual(records,read(file))
}
