import {read} from '../../season6/common.js'
export const Gale=read('season7/wild/gale.json')
export const enemies={
  Sweep:read('season7/wild/guard/sweep.json'),
  Citadel:read('season7/citadel/local.json'),
  Kestrel:read('models/kestrel.json'),
  Cross:read('season7/vtrace/cross.json'),
  Sparrow:read('season7/recipes/elite.json').bench.Sparrow,
  Snow:read('models/snow.json')
}
export const make=typhoon=>({...Gale,typhoon})
export const build=(stats,typhoon={},wild={})=>({build:{tank:54,stats},typhoon,wild:{...Gale.wild,...wild}})
const sprint=[7,7,7,7,5,0,0,0],burst=[7,5,7,7,7,0,0,0],short=[7,7,7,7,0,3,2,0],cloud=[7,7,7,7,2,2,1,0]
export const variants={
 Gale,
 Rim:make({mix:0,rim:.89}),
 Ring:make({mix:0,rim:1.2,bend:18,mixWild:.1,lead:.4}),
 Skirt:make({mix:0,rim:1.07,bend:10,mixWild:.5}),
 Tornado:build(sprint,{mix:0,rim:1.08,bend:16,mixWild:.26}),
 Cirrus:make({mix:0,rim:.94,bend:14,mixWild:.58,pattern:true,future:.35,reverse:true}),
 Hybrid:make({mix:0,rim:1.12,bend:16,mixWild:.85,lead:.43}),
 Guard:make({box:{mix:.92,block:370,push:.8}}),
 Wall:make({box:{mix:0,block:600,push:1.5,route:{range:620,avoid:7,margin:23}}}),
 Flank:make({box:{mix:0,block:260,push:1.4,route:{range:740,side:.5,avoid:7,margin:24}}}),
 Pin:make({box:{mix:0,block:270,push:.65,lead:.62,commit:2.4,far:200}}),
 Hawk:make({box:{mix:0,commit:3.5,far:50,tangential:1,lead:.72,pattern:true,reverse:true,future:.82,centerWeight:5}}),
 Rush:build([7,7,7,7,0,3,2,0],{mix:0,commit:3.8,far:80,lead:.64},{vertical:0,gap:80,margin:6,avoid:.3}),
 Ram:build([6,7,7,7,0,4,2,0],{mix:0,commit:3.8,far:30,lead:.5,wait:26,guard:120},{vertical:0,gap:80,margin:6,avoid:.1}),
 Shield:build([3,7,7,7,0,4,5,0],{mix:0,commit:3,far:160,lead:.35},{vertical:0,gap:160,margin:4,avoid:.5}),
 Steel:build([0,7,7,7,0,6,6,0],{mix:0,commit:3,far:160,lead:.35},{vertical:0,gap:160,margin:4,avoid:.5}),
 Lane:make({mix:0,route:{}}),
 Safe:make({mix:0,route:{range:785,side:.15,clear:.3,avoid:7,under:1.1,margin:27}}),
 Wheel:make({mix:0,route:{side:2.8,clear:1.3,avoid:5,under:1.8}}),
 Bend:build(sprint,{mix:0,route:{range:740,side:2,clear:1.1,avoid:3,under:2}}),
 Swift:build(sprint,{mix:0,route:{range:790,side:.7,clear:.45,avoid:7,under:2,margin:24,curve:19}}),
 Coast:make({mix:0,pattern:true,future:.24,reverse:true,centerWeight:.3,route:{range:705,side:1.7,clear:.8,avoid:6,under:1.8}}),
 Calm:make({mix:0,route:{range:560,side:.2,clear:.4,avoid:11,under:1.1,margin:28}}),
 Sprint:build(sprint,{mix:0}),
 Swoop:build(sprint,{mix:1.1}),
 Bolt:build(burst,{mix:1.3}),
 Slow:build(short,{mix:1.1}),
 Cloud:build(cloud,{mix:1}),
 Dart:build(sprint,{mix:1.1,pattern:true,future:.2,reverse:true,centerWeight:.25}),
 Reef:build(short,{mix:.5},{margin:15,turn:16,strafe:3,vertical:500}),
 Lift:build(burst,{mix:.9,lead:.75},{margin:16,gap:540,turn:26,strafe:2}),
 Beam:make({mix:1.1,pattern:true,reverse:true}),
 Flash:make({mix:.35,pattern:true,future:.65,centerWeight:4,reverse:true}),
 Spray:make({mix:1.5,pattern:true,future:.25,centerWeight:.2,reverse:true}),
 Belt:make({mix:.74,pattern:true,future:.24,centerWeight:2,reverse:false,tangential:.72,wall:.25,turn:50}),
 Charge:make({mix:1.5,pattern:true,centerWeight:4,future:.55,wait:8,guard:400}),
 Spin:make({mix:0,pattern:true,future:.77,reverse:true,centerWeight:.5}),
 Wake:make({mix:1.1,pattern:true,future:.7,reverse:true,centerWeight:.4,sector:.06}),
 Kite:make({}),
 Escape:make({mix:3.5,pace:6.1,round:8}),
 Orbit:make({mix:0,tangential:2.6,commit:1.35,far:535,orbit:1,wall:1.6}),
 Slip:make({mix:.8,tangential:1.3,orbit:1,wall:.7,commit:1,far:545}),
 Dash:make({mix:0,commit:3.4,far:125,tangential:.25,lead:.42}),
 Circle:make({mix:.45,tangential:2,turn:125,wall:1,lead:.52}),
 Stop:make({mix:0,tangential:1,turn:56,lead:-.25})
}

const focus={onlyBox:true,jitter:variants.Spray.typhoon,wide:variants.Kite.typhoon}
variants.Breeze=make({...focus,box:variants.Calm.typhoon})
variants.Sail=make({...focus,box:variants.Safe.typhoon})
variants.Gyre=make({...focus,box:{...variants.Spray.typhoon,...variants.Safe.typhoon}})
