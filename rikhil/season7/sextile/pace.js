import {run,targets} from './games.js'
import {modes} from './probe.js'
const p={lock:true,correction:0}
export const players={
 Windrose:null,Motion:p,Steady:{...p,strafe:true},Shift:{...p,bait:true,orbit:4},
 Snap:{...p,flip:.55,orbit:4,turn:54},Jet:{...p,flip:.33,gap:3,orbit:6,range:570},
 Circle:{...p,turn:200,orbit:5,gap:3,range:500},Free:{...p,wall:6,strafe:true,orbit:4,gap:4,range:540},
 Lateral:{...p,cross:5,orbit:0,trust:1,stick:1},Hide:{...p,orbit:4,range:700,gap:6,core:true},
 React:{...p,orbit:0,gap:0,core:true,danger:13,trust:1,margin:22,stale:10},
 Dodge:{...p,core:true,danger:12,orbit:3,margin:36,rocket:16,horizon:38,stale:8},
 Tap:{...p,flip:.5,orbit:2,wall:4,range:550,stale:4},Recoil:{...p,rocket:12,core:true,orbit:5,margin:5,turn:70},
 Glance:{...p,orbit:5,range:540,turn:90,delay:8,stale:12,trust:0,side:-1},
}
if(import.meta.main)run('pace',players,{Rocketeer:targets.Rocketeer},1770200000,modes,9,1400)
