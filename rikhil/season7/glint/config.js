import {read,save} from '../../season6/common.js'
import {build} from '../builds.js'
export function config(seed,starts,limit){
 const {Ranger}=read('season7/glint/roster.json')
 const pilot={...read('models/aurora.json'),lens:{mode:'learned',net:read('season7/lens/network.json')}}
 const alter=(stats,p)=>({build:build(22,stats),wild:{...Ranger.wild,...p}})
 const held={
   Sprint:alter([4,7,7,7,7,0,1,0],{gap:595,vertical:600,turn:23,strafe:1.8,lead:.86,extra:1}),
   Distant:alter([1,7,7,7,7,1,3,0],{gap:885,vertical:795,turn:51,strafe:.9,lead:.73,extra:3}),
   Durable:alter([0,7,7,7,6,2,4,0],{gap:625,vertical:590,lead:.35,extra:6,spin:1}),
   Orbiting:alter([3,7,7,7,7,0,2,0],{vertical:0,gap:690,turn:37,orbit:2.1,lead:.65,extra:2})
 }
 return {version:1,seed,starts,limit,pilot,train:{Ranger},held,
   modes:['standard','arena','open','physics','lag','arrival','burst','half']}
}
if(import.meta.main){
 const [name,seed,starts,limit]=process.argv.slice(2)
 if(!/^glint-[a-z0-9-]+$/.test(name))throw Error('Bad filename')
 save('runs/s7/'+name+'.json',config(+seed,+starts,+limit))
}
