import {load,run,gaps,file} from './games.js'
import {trial} from './defense.js'
import {refine} from './refine.js'
import {ranked,score} from './stats.js'
import {save} from '../../season6/common.js'
export function select(){
 const data=load('refine')
 const ranking=ranked(data)
 // The prior is separately present in every panel even if it wins.
 const id=ranking.find(r=>r.id!=='Vortex').id
 return {id,policy:refine.players[id],ranking}
}
export const transfer={
 Drift:{speed:0,move:1,delay:2},
 Bank:{speed:1,regen:1,turn:.6},
 Tempest:{family:'rapid5',speed:0,turn:.75},
 Flood:{family:'dual5',speed:1,delay:4},
 Rapid:{family:'rapid5',speed:2,move:1,close:.45,range:320},
 Eddy:{family:'dual5',speed:0,lead:.27}
}
export const controls={Self:{},Normal:{speed:4},Fast:{speed:7},Dual:{model:'dual5'},
 Atlas:{model:'atlas'},Orbit:{model:'orbit'},Bolt:{model:'bolt'},Haven:{model:'haven2'}}
export const regular=['center','physics','half','sampled','near','far']
export function studies(policy){
 const players={Vortex:{},Spindrift:policy}
 const ablation=policy.evade?{AssumeFast:{...policy,assume:7}}:policy.aim?{NoAim:{...policy,aim:null}}:{}
 return {
  fixed:{players,bench:trial.bench,seed:2145040000,conditions:gaps,n:6},
  fresh:{players:{...players,...ablation},bench:transfer,seed:2145050000,conditions:gaps,n:6},
  controls:{players,bench:controls,seed:2145060000,conditions:gaps,n:2},
  cadence:{players,bench:{...trial.bench,Drift:transfer.Drift},seed:2145070000,conditions:regular,n:2}
 }
}
if(import.meta.main){
 const choice=select()
 console.log(choice)
 save(file('choice'),choice)
 for(const [name,spec] of Object.entries(studies(choice.policy))){
  const packet=run(name,spec)
  const result=score(packet)
  save(file(name+'-report'),result)
  console.log(name,result.Spindrift.all)
 }
}
