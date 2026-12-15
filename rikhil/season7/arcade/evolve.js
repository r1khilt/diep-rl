import {save} from '../../season6/common.js'
import {rng} from '../../sim/engine.js'
import {schedule,load,play} from './game.js'
const parents={Coast:{...load('polar'),glint:{mode:'coast'}},Solstice:load('solstice')}
export function variant(k,p){
 const w=parents[k]
 return {...w,glint:{...w.glint,steer:true,...p}}
}
export function mutate(w,r){
 const j=(v,d)=>v+(2*r()-1)*d
 return {gap:Math.round(j(w.gap,95)),turn:Math.max(10,Math.round(j(w.turn,14))),
    drive:Math.max(.5,j(w.drive,.8)),avoid:Math.max(.1,j(w.avoid,2)),hold:j(w.hold,.6),
    slide:j(w.slide,.7),margin:j(w.margin,6),parry:r()<.3}
}
if(import.meta.main){
 const random=rng(1692100000),history=[],chosen={}
 let seed=1692200000,ticks=0,jobs=0
 for(const k in parents){
   let best={gap:365,turn:48,drive:2,avoid:6,hold:1,slide:.8,margin:20}
   for(let i=0;i<3;i++){
     const population=[best,...Array.from({length:4},()=>mutate(best,random))]
     const policies=population.map(p=>variant(k,p))
     const scores=population.map(()=>0)
     for(const q of schedule(seed,2,{[k]:true},['short','sampled','burst'])){
       for(const [j,b] of policies.entries()){
         const g=play(q,b,{fixed:0,orrery:true})
         ticks+=g.ticks;jobs++
         scores[j]+=(1-g.result)/2
       }
     }
     seed+=6
     best=population[scores.indexOf(Math.max(...scores))]
     history.push({k,i,best,scores})
     console.log(k,i,scores,jobs)
   }
   chosen[k]=best
 }
 save('season7/arcade/opponents.json',{jobs,ticks,history,chosen})
}
