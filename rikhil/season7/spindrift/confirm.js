import {run,gaps} from './games.js'
export const confirm={seed:2145010000,n:8,conditions:gaps,bench:{Vortex:{}},
 players:{Self:{},Crawler:{speed:1},Tortoise:{speed:0},Two:{speed:2},Hook:{speed:1,turn:1.15},Offset:{speed:1,delay:1}}}
if(import.meta.main)run('confirm',confirm)
