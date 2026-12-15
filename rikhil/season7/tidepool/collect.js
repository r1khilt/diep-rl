import {play,schedule} from './game.js'
import {target,rivals} from '../weir/fit.js'
import {save} from '../../season6/common.js'
import assert from 'node:assert/strict'
const enemies={...target,...rivals(2050100000,3)}
const groups=['burst','reduced','heavy','jitter','uneven','loss']
for(const mode of groups){
 const seed=2050200000+groups.indexOf(mode)*10000
 const records=[]
 for(const q of schedule(seed,12,enemies,[mode])){
   const a=play(q,enemies[q.enemy],{record:true})
   const b=play(q,enemies[q.enemy],{record:true,force:true})
   assert.deepEqual(a.samples[0],b.samples[0])
   records.push([a,b])
 }
 save('season7/tidepool/train-'+mode+'.json',records)
 console.log(mode,records.length,records.reduce((n,[a,b])=>n+(b.result-a.result)/2,0))
}
