import {run,gaps} from './games.js'
export const players={Vortex:{},Far:{response:true,tactic:{gap:570,drive:1.9}},Wide:{response:true,tactic:{gap:670,drive:2.9,sweep:1.1}},
 Dodge:{response:true,evade:{}},Range:{response:true,evade:{gap:655,avoid:11,drive:3,orbit:.35}},
 Cut:{response:true,evade:{gap:410,drive:1,avoid:6,orbit:1.7,turn:27}},
 Cautious:{response:true,evade:{gap:485,drive:1.1,avoid:14,trust:2,orbit:0}},
 Slide:{response:true,tactic:{sweep:1.15,period:40}},Stick:{response:true,tactic:{drive:.8,gap:480}}}
export const trial={players,bench:{Crawler:{speed:1},Tortoise:{speed:0},Hook:{speed:1,turn:1.15}},conditions:gaps,n:2,seed:2145020000}
if(import.meta.main)run('defense',trial)
