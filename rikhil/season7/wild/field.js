import {read} from '../../season6/common.js'
import {build,legal,types,preset} from '../builds.js'

export const families={
  horizon:[22,21,15,6,19,28,43],
  payload:[55,54,49,25,10],
  lattice:[34,32,44,35,31,33],
  current:[48,11,26,12,17,52],
  chase:[23,24,9,50,51,36,38],
  focus:[14,29,39,20,2,7,1],
  wheel:[5,4,3,8,13,18,40,41,0]
}
export const familyOf=id=>Object.keys(families).find(k=>families[k].includes(id))
export const Kestrel=read('models/kestrel.json')
const Cross=read('season7/vtrace/cross.json')
export const rivals={
  Kestrel,Cross,Rook:{...Cross,crush:read('season7/crush/local.json').crush},
  Sparrow:read('season7/recipes/elite.json').bench.Sparrow,
  Dance:read('models/dance.json'),Snare:read('season7/exploiters/snare.json'),
  Citadel:read('season7/citadel/local.json'),Snow:read('models/snow.json'),Oracle:read('models/oracle.json'),
  Bolt:read('models/bolt.json')
}
const quick=[5,7,7,7,7,0,0,0],guard=[0,7,7,7,7,3,2,0],light=[7,5,7,7,7,0,0,0]
const cannon=[7,3,7,7,7,1,1,0],ram=[7,7,0,0,0,7,7,5]
export function opening(id,i=0){
  const family=familyOf(id)
  if(!family||!legal.includes(id))throw Error('Not a Wild class')
  let stats=[quick,light,guard][i%3]
  let w={}
  if(family==='horizon'){
    const far=540/types[id].fieldFactor
    const height=(far+575)/2
    w={gap:height+40,vertical:height,strafe:1.2,offset:1,orbit:.4,wall:.65,
      turn:51,drive:2,avoid:7,margin:29,lead:.6,center:-.2}
    if(i%3===1)w={...w,vertical:0,strafe:0,orbit:1.75,turn:24,gap:625,lead:.38}
    if(i%3===2)w={...w,drive:2.6,strafe:2.1,margin:34,turn:27,lead:.9}
  }else if(family==='payload'){
    stats=[light,cannon,quick][i%3]
    w={gap:540,orbit:1.45,turn:26,avoid:7,margin:30,lead:.46}
    if(i%3===1)w={gap:160,drive:2.5,orbit:.7,guard:330,reverse:420,margin:15,avoid:1.45,lead:.62}
    if(i%3===2)w={gap:760,vertical:615,strafe:1.5,offset:1,turn:37,orbit:.3,lead:.2,margin:31}
  }else if(family==='lattice'){
    stats=[guard,quick,light][i%3]
    w={gap:180,drive:2.4,orbit:.35,lead:.62,turn:52,avoid:1.3,margin:11,shelter:1.2}
    if(i%3===1)w={gap:310,drive:2,orbit:1.3,lead:.3,avoid:2,margin:10}
    if(i%3===2)w={gap:0,drive:3.5,orbit:.2,lead:.55,avoid:.47,margin:3,reverse:id===32?25:0}
  }else if(family==='current'){
    w={gap:570,margin:27,avoid:6,orbit:.85,turn:44,lead:.5}
    if(i%3===1)w={...w,gap:680,vertical:610,strafe:1.3,offset:.6,drift:73}
    if(i%3===2)w={...w,orbit:.25,gap:325,margin:14,lead:.25,avoid:2}
  }else if(family==='chase'){
    const dash=[9,23,24].includes(id)
    if(!dash||i%3===0){
      stats=dash?ram:preset(id).stats
      w={gap:0,drive:4,orbit:0,chase:2.4,center:0,wall:0,avoid:.55,margin:7,lead:.55}
      if(i%3===1)w={...w,orbit:1.7,turn:60,avoid:1.5}
      if(i%3===2)w={...w,avoid:2.5,margin:13}
    }else w={gap:i%3===1?225:510,orbit:1.65,drive:2,lead:.45,margin:24,chase:1}
  }else w={gap:[425,570,195][i%3],orbit:1.6,lead:.4,turn:25,margin:[26,29,14][i%3],stack:1.08}
  return {build:build(id,stats),wild:w}
}
