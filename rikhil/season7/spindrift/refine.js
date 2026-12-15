import {run,gaps} from './games.js'
import {players,trial} from './defense.js'
const {Dodge,Cut}=players
export const arms={Vortex:{},Cut,Dodge,Forecast:{...Cut,aim:{lead:.75}},Aim:{response:true,aim:{lead:.55}},
 Long:{...Dodge,aim:{lead:1.08}},Pivot:{response:true,evade:{gap:385,drive:1.25,avoid:10,orbit:.45,turn:54,lag:4,horizon:41}},
 Safe:{response:true,evade:{gap:570,drive:1.8,avoid:15,orbit:.2,turn:55,lag:4,horizon:45}}}
export const refine={...trial,seed:2145030000,players:arms,n:3}
if(import.meta.main)run('refine',refine)
