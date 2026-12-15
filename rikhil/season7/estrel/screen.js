import {train,core,run,load} from './games.js'
import {school} from './index.js'
import {build} from '../builds.js'
export function screen(){
 const {w}=load('weights')
 const players={School:{},Forecast:{w},Blend:{w,mix:.55},Pace:{w,extra:0,lead:1.18},
  Fast:{w,extra:0,lead:.83},NoLead:{w,lead:.2},
  Swarm:{tether:{range:65,wing:.2}},Circle:{tether:{range:165,wing:1}},
  Sweep:{w,tether:{range:235,wing:1.4}},Wide:{tether:{range:280,wing:1.8,trust:6}},
  Shock:{tether:{range:0,wing:0,brake:0,trust:1}},
  Tough:{build:build(52,[3,7,7,7,7,0,2,0])},
  FastBody:{build:build(52,[7,7,7,7,5,0,0,0])},
  Close:{school:{pilot:{...school.school.pilot,wind:{...school.school.pilot.wind,range:425,vertical:465}}}}}
 return {players,bench:train,conditions:core,seed:1793110000,n:3}
}
if(import.meta.main)run('screen',screen())
