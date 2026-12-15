import {make,wind,spread,refs} from './open.js'
import {run} from './run.js'
const move=(escape={},engage=0)=>make({...wind,wind:undefined,escape,engage})
const group=(squad={},startGroup=1,stopGroup)=>make({...wind,squad,startGroup,stopGroup})
export const players={...refs,
 Crane:move(),Retreat:move({risk:3,retreat:8,pull:1,zone:640,side:0}),High:move({zone:672,side:.4}),
 Loose:move({range:830,side:6,retreat:.25,spin:3}),Shadow:move({zone:530,side:.5,cover:.95}),
 Shift:move({range:680,bait:250,period:66,spin:4,retreat:.5}),
 Rush:move({range:340,side:6,retreat:0,spin:3,wall:3}),
 Drift:move({zone:572,side:3,range:830,retreat:1,risk:6,margin:20},30),
 Screen:move({},32),Flick:move({commit:6,risk:20,heavy:2.5,cover:.9,margin:12},15),
 Sidestep:move({zone:600,turn:25,risk:9,spin:3,side:.5,along:2,commit:7}),
 Team:group(),Wide:group({launchWidth:280,width:280,deep:215,charge:300}),
 Keep:group({preserve:true,deep:240,orbit:155,launchWidth:190}),
 Shield:group({protect:18,screen:110}),Hatch:group({protect:12,screen:160,deep:255,orbit:140,lead:.93}),
 Guard:group({protect:24,screen:180,deep:280,width:120,dodge:.2}),
 Plant:group({protect:34,screen:90,dodge:0,ready:1},1,70),
 Cut:group({charge:15,launchWidth:245,deep:40,width:280,look:16},24),
 Close:group({deep:30,charge:90,orbit:0,width:140,dodge:3.5},48),
 Disc:group({charge:180,launchWidth:145,deep:240,orbit:160,pulse:48,split:30,width:170,dodge:2}),
}
if(import.meta.main)await run('probe',players,1670100000,4,1000,spread)
