import assert from 'node:assert/strict'
import {read,save} from '../../../season6/common.js'
import {pairs,summarize} from '../../league.js'
import {withPool} from '../../../season4/pool.js'
import {interval} from '../../stats.js'
import {variants} from './screen.js'

const rivals={Veer:read('season7/gauntlet/counters/veer.json'),Quay:read('season7/quay/balanced.json'),Formation:read('season7/formation/local.json'),Citadel:read('season7/citadel/local.json')}
const Jetty=read('models/jetty.json')
const actor=flank=>({...Jetty,riptide:{factory:{...variants.Echo,flank}}})
const Tight=actor({until:21,width:54,speed:5.4})
const Fast=actor({until:17,width:40,speed:4.7})
const Wide=actor({until:26,width:78,speed:5.9})
const modes=['open','standard','arena']
const stage=process.argv[2]??'screen'
const [seed,n,players]=stage==='screen'?[1902882000,5,{Jetty,Tight,Fast,Wide}]:[1902883000,8,{Jetty,Fast,Wide}]
const schedule=player=>modes.flatMap((mode,i)=>Object.entries(rivals).flatMap(([enemy,rival])=>
  pairs(player,rival,seed+100*i,n,mode,1500).map(job=>({...job,enemy}))))
const record={seed,n,modes,rivals:Object.keys(rivals)}
const file='riptide-factory-flank-'+stage+'.json'
assert.ok(['screen','check'].includes(stage))
if(process.argv[3]==='run'){
  const outcomes={}
  await withPool(async(play,usage)=>{
    for(const [id,player] of Object.entries(players)){
      const games=await play(schedule(player))
      outcomes[id]=games.map(g=>g.result)
      console.log(id,usage)
    }
  },2)
  save('runs/s7/'+file,{...record,outcomes})
}
const {outcomes,...header}=read('season7/riptide/factory/flank-'+stage+'.json')
assert.deepEqual(header,record)
assert.deepEqual(Object.keys(outcomes),Object.keys(players))
if(process.argv[3])assert.deepEqual(read('runs/s7/'+file),{...record,outcomes})
const rows={}
for(const [id,player] of Object.entries(players)){
  const jobs=schedule(player)
  assert.equal(outcomes[id].length,jobs.length)
  const r=rows[id]=jobs.map(({enemy,seed,seat,condition},i)=>({enemy,seed,seat,condition,result:outcomes[id][i]}))
  for(const subset of [Object.keys(rivals),['Veer','Quay'],['Formation','Citadel']]){
    const filter=g=>subset.includes(g.enemy)
    const g=r.filter(filter),{w,l,d}=summarize(g)
    console.log(id,subset.join('/'),w,l,d,interval(g,rows.Jetty.filter(filter)))
  }
}
