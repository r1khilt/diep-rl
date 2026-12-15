import {read} from '../../season6/common.js'
import {compare} from '../drift/report.js'
import {router} from './index.js'

const data=read(process.argv[2]??'season7/sonar/pilot.json')
const scores=compare(data,'Sonar')
for(const key of ['all',...new Set(data.tasks.map(t=>t.enemy))]){
 const {scores:panel,deltas}=scores[key]
 console.log(key,panel)
 if(key==='all')for(const [name,d] of Object.entries(deltas))console.log(name,d.points)
}
const rows=read('season7/sonar/sonar-fixture.json')
for(const mode of ['full','mean','frame']){
 const net=read('season7/sonar/sonar-'+mode+'.json')
 let start,checksum=0
 for(let k=0;k<1100;k++){
   if(k===100)start=performance.now()
   const forward=router(net)
   for(const row of rows)checksum+=forward(row)
 }
 console.log(mode,(performance.now()-start)/rows.length,'us per tokenized frame',checksum)
}
