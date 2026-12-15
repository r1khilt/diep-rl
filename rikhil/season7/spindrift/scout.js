import {run,gaps} from './games.js'
export const first={
 players:{Self:{},D1:{delay:1},D3:{delay:3},D5:{delay:5},D8:{delay:8},D12:{delay:12},
  Heavy:{speed:3},Swift:{speed:7},Crawler:{speed:1},Mobile:{move:2},Regen:{regen:2},
  Ram:{close:2,range:50},Orbit:{turn:1.15},Step:{tactic:{drive:1.7,gap:200,sweep:.8}},
  Atlas:{model:'atlas'},Rapid:{model:'rapid5'}},
 bench:{Vortex:{}},seed:2145000000,conditions:gaps,n:4
}
if(import.meta.main)run('scout',first)
