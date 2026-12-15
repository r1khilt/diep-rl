import {targets,run} from './games.js'
export const presets={
 Windrose:null,Lead:{drive:0,correction:1},Ahead:{drive:0,lead:1.1,extra:2,correction:1},
 Body:{drive:0,lead:.3,correction:1},Blend:{drive:0,correction:.5},Motion:{correction:0},Both:{},
 Rush:{gap:6,range:235,orbit:.5},Chase:{range:290,gap:3,orbit:2.5,correction:0},
 Far:{range:660,gap:5,orbit:1.8},Sweep:{orbit:5,turn:85,trust:0,gap:2.5,range:410},
 Sidestep:{orbit:3,turn:72,trust:0,gap:1,range:350,correction:0},
 Juke:{orbit:3,turn:14,trust:1,gap:1,range:440,correction:0},
 Danger:{trust:2,danger:16,gap:0,orbit:0,correction:0,margin:45},
 Escape:{trust:1,danger:15,margin:48,range:590,orbit:4,turn:65},
 Spin:{trust:.1,danger:1,margin:10,range:370,orbit:5,turn:100,side:-1,correction:.8},
}
export const players=Object.fromEntries(Object.entries(presets).map(([k,p])=>[k,p&&{radius:18,threshold:2,...p}]))
export const modes=['jitter','loss','burst','uneven']
if(import.meta.main)run('probe',players,{Rocketeer:targets.Rocketeer},1770100000,modes,6,1100)
