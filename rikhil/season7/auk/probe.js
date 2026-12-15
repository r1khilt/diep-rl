import {run,targets} from './games.js'
export const initial={
 Haven2:null,Close:{},Raw:{recover:false},Older:{detect:'prior'},Either:{detect:'either'},
 Agile:{drive:5,orbit:2,turn:30,relative:true,gap:56},Hard:{drive:6,orbit:0,gap:35,dodge:4},
 Cross:{drive:2,orbit:4,turn:48,gap:265,wall:3},Pressure:{drive:4,orbit:1,gap:230,turn:75,side:1.8},
 Vertical:{edge:6,gap:375,drive:2,wall:3,orbit:1},Flip:{bait:.48,orbit:4,drive:3},
 Weave:{bait:.22,orbit:3,relative:true,gap:100,drive:5},
 Escape:{drive:0,orbit:0,dodge:14,margin:28,trust:2,stick:.25,second:2,recover:false,edge:0,wall:0,residual:.1},
 Drift:{drive:0,orbit:0,trust:1.5,margin:32,second:3,prior:1,dodge:12,delay:4},
 Aim:{aimOnly:true,aim:.8,lead:.7},Memory:{aimOnly:true,memory:1},Body:{aimOnly:true,aim:1,lead:.23},
 Together:{aim:.75,lead:.65,drive:3,orbit:2,gap:180},Over:{aim:1,lead:1.2,delay:6,drive:3,orbit:4}
}
export const focus=['jitter','burst','uneven','loss','near','sampled']
if(import.meta.main)run('probe',initial,targets,1940100000,focus,4,1300)
