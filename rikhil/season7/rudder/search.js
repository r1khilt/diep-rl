import {roster} from '../equinox/recipe.js'
import {play,schedule} from './game.js'
import {summarize} from '../league.js'
import {save} from '../../season6/common.js'
export const basic={gap:375,orbit:1,turn:40,lead:0,hold:.25,on:100,off:0,wait:0,rest:0}
export const arms={Keep:{keep:true},Basic:basic,
 Wheel:{...basic,turn:0},Bait:{...basic,turn:66,gap:440},Slip:{...basic,turn:22,gap:390,hold:.7},
 Step:{...basic,on:40,off:24,wait:90,rest:32},Late:{...basic,on:70,off:35,wait:535,rest:30},
 Pin:{...basic,gap:310,turn:36,lead:.12,hold:.58,rest:55},
 Wide:{...basic,gap:465,turn:32,orbit:1.6,hold:.42,wait:130},
 Dash:{...basic,gap:350,turn:60,orbit:1.8,hold:1,wait:145,rest:45}}
export function race(arms,seed,n,modes,rivals={Triplet:roster.Triplet}){
 const records={}
 for(const [name,p] of Object.entries(arms)){
   const gs=records[name]=[]
   for(const q of schedule(seed,n,rivals,modes))gs.push(play(q,rivals[q.enemy],p))
   const {w,l,d}=summarize(gs)
   console.log(seed,name,w,l,d,gs.filter(g=>g.id).length)
   save('runs/s7/rudder-'+seed+'.json',records)
 }
 return records
}
if(import.meta.main)race(arms,1750100000,3,['center','open','half','sampled','short','burst'])
