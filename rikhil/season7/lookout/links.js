import {build} from '../builds.js'
import {save} from '../../season6/common.js'
import {players,rosters} from './panel.js'
const {Flank,Wild}=rosters.first
const alter=(stats,setting)=>({build:build(43,stats),wild:{...Wild.wild,...setting}})
export const variants={
  Drift:alter([2,7,7,7,7,1,2,0],{vertical:720,strafe:3,turn:22}),
  Long:alter([1,7,7,7,7,0,4,0],{vertical:880,strafe:.65,offset:1.4,turn:56}),
  Slow:alter([0,7,7,7,6,3,3,0],{vertical:650,turn:28,lead:.4}),
  Fast:alter([4,7,7,7,7,1,0,0],{vertical:600,turn:60,lead:.55,strafe:.8})
}
export const comparison={players:{Squall:players.Squall,Snap:players.Snap},bench:{Flank,Wild,...variants},
  seed:959830000,count:24,limit:1500,conditions:['standard','danny'],profiles:{
    stride:{stride:2},sampled:{stride:2,inputTicks:2},late:{stride:2,inputTicks:4},clean:{}}}
if(import.meta.main)save('runs/s7/transfer7-lookout-in.json',comparison)
