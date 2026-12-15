import {read,save} from '../../season6/common.js'
import {run} from './run.js'
import {gate,spread} from './open.js'
import {rank} from './evolve.js'
import {file,modes} from './pick.js'
export function variants(picked){
 const players={Gate:gate,Picked:picked}
 const configs={
  Rim:{},Far:{exit:1100,room:180},Y:{exit:1100,onlyY:true},Switch:{room:0,exit:1100},
  Front:{exit:1100,room:360,horizon:27,weight:5,trust:.75,urgent:14,danger:380},
  Fast:{exit:1100,room:340,weight:6,side:2,onlyY:true,horizon:14,danger:470},
  Wide:{band:640,exit:1100,room:180,danger:450},
  Safe:{band:581,exit:1100,room:260,horizon:18,danger:540,urgent:17,stick:90},
  Drift:{room:165,exit:340,lead:.3,weight:3.6,side:3,turn:23},
  Timid:{start:45,exit:240,room:30,stale:4},
  Early:{end:55,exit:1100,room:400,danger:450},
  Hard:{band:620,side:0,weight:9,exit:1100,room:1000,onlyY:true,danger:380},
  Loose:{side:1.8,lean:-.1,weight:1,trust:2,danger:490,exit:300,room:145},
  Pursue:{exit:1000,side:0,lean:1.4,horizon:27,weight:3,lead:1.1,stale:30},
  Short:{band:591,horizon:14,exit:255,danger:320,room:50,stick:150},
  Pivot:{exit:1100,stick:0,room:55,side:2,danger:400,horizon:26,turn:55}
 }
 for(const [id,veil] of Object.entries(configs)){
   players[id]={build:picked.build,kitehawk:{...picked.kitehawk,veil}}
   players['G'+id]={build:gate.build,kitehawk:{...gate.osprey,veil}}
 }
 return players
}
export async function spacing(){
 const players=variants(read(file('pick')).selected)
 const data=await run('spacing',players,1674000000,6,1200,spread,modes)
 const ranking=rank(data,players)
 save(file('spacing'),{players,data,ranking})
 console.log(ranking.slice(0,4))
}
if(import.meta.main)await spacing()
