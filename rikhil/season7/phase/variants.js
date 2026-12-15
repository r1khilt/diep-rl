import {read} from '../../season6/common.js'
import {Cross} from '../sight/config.js'
const make=phase=>({...Cross,phase})
const press=press=>make({jitterOnly:true,press})
const curve=curve=>make({jitterOnly:true,curve})
const path=(params,curve)=>make({jitterOnly:true,path:{...Cross.vtrace.core,...params},curve})
const screen=(screen,curve)=>make({jitterOnly:true,screen,curve})
const zig={blend:0,pattern:1,width:85}
const charge=options=>screen({orbit:.9,drive:2.2,margin:22,horizon:18,block:.12,gap:300,wall:.45,...options})
const Cover=read('season7/phase/cover.json')
const finish=params=>screen({...Cover.phase.screen,finish:{
  start:1000,late:1190,minimum:.47,wallRange:185,
  drive:5.1,danger:3.5,margin:12,gap:125,follow:.22,block:.05,wall:.1,orbit:.62,...params
}})
export const entries={
  Cover,
  Charge:finish({}),
  Wedge:finish({start:720,minimum:.6,wallRange:140,late:1280,danger:4.4}),
  Cusp:finish({start:1090,minimum:.31,margin:8,drive:6,danger:2.2}),
  Pierce:finish({start:820,late:1050,minimum:.55,margin:8,orbit:.2,follow:.3}),
  Ghost:finish({start:975,late:1200,minimum:.46,margin:8,drive:7,danger:2,orbit:1.7,turn:22}),
  Vice:finish({start:1115,late:1300,minimum:.54,margin:16,danger:5,gap:185}),
  Overrun:charge({drive:4,margin:18,gap:220,hold:.15,block:.04}),
  Blitz:charge({burst:2.75}),
  Corner:charge({burst:1.3,bias:1.1,follow:.15,cut:.9}),
  BlitzLate:charge({burst:3.1,need:5,life:660,holdHealth:.32}),
  RallyDrive:charge({burst:3.8,need:3,life:420,holdHealth:.5,drive:2.8}),
  Filter:charge({burst:1.8,need:4,life:460,margin:26,drive:2.7,turn:26,orbit:1.45}),
  Track:charge({drive:2.8,follow:.18,wall:.15,cut:.85,horizon:22,margin:17}),
  Reverse:charge({drive:2.8,follow:.14,wall:.3,turn:16,orbit:1.85,block:.05,margin:20}),
  Screen:screen({}),
  Parry:screen({orbit:1.7,drive:2,margin:28,horizon:18,block:.15,turn:25}),
  Rush:screen({orbit:.9,drive:2.2,margin:22,horizon:18,block:.12,gap:300,wall:.45}),
  Stake:screen({orbit:1.85,drive:1.6,margin:25,horizon:20,block:.35,turn:32,wall:.1},zig),
  Net:screen({margin:28,danger:10,drive:2,orbit:2,turn:33,wall:.1,bias:.8}),
  Post:screen({drive:2,orbit:1.55,turn:34,bias:.9,corner:180,margin:26,horizon:18}),
  Hawk:path({gap:535,orbit:.86,turn:54}),
  Dancer:path({gap:375,orbit:2.2,turn:38,center:.15}),
  Tight:path({gap:280,orbit:1,turn:45,center:.2,margin:25}),
  Drive:path({gap:200,orbit:.5,turn:20,center:.4,margin:18}),
  WideGuard:path({gap:510,orbit:1.6,turn:64,center:-.4,margin:32}),
  Slow:path({gap:410,orbit:.6,turn:85,center:0,margin:30}),
  Trap:path({gap:435,orbit:1.7,turn:90,center:.2,margin:30,chase:1.6}),
  Swerve:path({gap:410,orbit:2,turn:32,center:.25,margin:28},{blend:0,pattern:1,width:85}),
  Learn:curve({}),
  Fast:curve({rate:.6,width:68,pattern:1}),
  Pulse:curve({rate:.11,blend:.65,width:105,pattern:2}),
  Dart:curve({rate:.05,width:85,pattern:3,tilt:-28}),
  Swing:curve({rate:.22,width:92,pattern:4}),
  Zig:curve({blend:0,pattern:1,width:85}),
  Split:curve({blend:0,width:110}),
  Fork:curve({blend:0,width:100,pattern:3,tilt:-50}),
  Guard:press({}),
  Follow:press({drive:.86,cut:.1,follow:.15,gap:470,free:.8}),
  Edge:press({drive:1.5,cut:1.3,follow:.06,gap:445,free:.05,arc:7}),
  Hook:press({drive:1.65,cut:.75,follow:.12,gap:465,free:.55}),
  Trail:press({drive:0,cut:0,follow:0,blind:65,blindLead:.75}),
  Zone:press({drive:1.2,cut:1.05,follow:.12,gap:565,free:.75,reset:18}),
  Lock:make({}),
  Phase:make({jitterOnly:true}),
  Strong:make({stack:1.08}),
  Wide:make({center:2,stack:1.08}),
  Left:make({spin:1,stack:1.08})
}
