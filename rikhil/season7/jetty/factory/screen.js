import {read,save} from '../../../season6/common.js'
import {pairs,summarize} from '../../league.js'
import {withPool} from '../../../season4/pool.js'
import {interval} from '../../stats.js'
import assert from 'node:assert/strict'

const base=read('models/squall.json')
const rivals={Veer:read('season7/gauntlet/counters/veer.json'),Quay:read('season7/quay/balanced.json')}
const variants={
  Squall:null,
  Focus:{focus:2.2,lead:.84,tilt:.4,save:0,drag:1,offset:.4},
  Shield:{focus:1.5,lead:.7,tilt:.8,save:0,drag:1,offset:.2},
  Rush:{focus:.6,lead:.98,tilt:1.2,save:0,drag:1,offset:.5,feint:.15,period:9},
  Glide:{focus:1.15,lead:.72,tilt:.7,drag:1,dodge:.23,offset:.45},
  Sweep:{focus:.88,lead:.78,tilt:.7,save:0,offset:.7,feint:.45,period:11},
  Head:{focus:.32,body:.8,lead:.95,tilt:1.7,save:0,drag:1,offset:.2},
  Dive:{focus:1.3,lead:.76,tilt:.85,save:0,drag:1,offset:0,feint:.6,period:8},
  Block:{focus:1.5,lead:.55,tilt:.9,drag:1,save:0,offset:-.3,range:230},
  Pierce:{focus:.1,body:.88,lead:.9,drag:1,save:0,offset:.1},
  Narrow:{focus:.27,body:.94,lead:.85,tilt:1.7,save:0,drag:1,offset:0},
  Race:{focus:.2,body:.85,lead:.95,drag:1,offset:0,save:0,feint:.23,period:11},
  Shove:{focus:.35,body:.75,lead:.8,tilt:1.4,drag:1,offset:.1,save:0,feint:.06,period:5},
  Lead:{focus:.26,body:1,lead:.95,tilt:1,save:0,drag:1,offset:.8},
  Shadow:{focus:.33,body:.62,lead:.78,tilt:2,drag:1,offset:.1,save:0,feint:.28,period:7},
  Track:{focus:.8,lead:.94,tilt:2.5,drag:1,save:.05,offset:.5,feint:.1,period:5},
}
for(const [name,cut,swerve,period] of [
  ['Direct',0,0,10],['Cut',24,0,10],['LeadCut',50,.1,13],
  ['Break',17,.34,16],['TrackCut',31,.25,8],['Close',9,.5,4],
  ['Turn',9,.15,10],['Stride',17,.14,6],['Crab',-7,.2,8]
])variants[name]={...variants.Shove,cut,swerve,period}
const stage=process.argv[2]??'screen'
const plans={
  screen:[1902200000,5,['open'],'Focus Shield Rush Glide Sweep Head Dive Block Track'],
  refine:[1902210000,4,['open','standard'],'Head Rush Pierce Narrow Race Shove Lead Shadow'],
  motion:[1902220000,4,['open','standard'],'Shove Direct Cut LeadCut Break TrackCut Close Turn Stride Crab'],
  select:[1902230000,5,['open','standard','arena'],'Break Turn Stride'],
  check:[1902250000,12,['open','standard','arena'],'Turn'],
}
assert.ok(Object.hasOwn(plans,stage),'Unknown Factory development panel')
const [seed,n,modes,picks]=plans[stage]
const roster=['Squall',...picks.split(' ')]
const results={}
let control
await withPool(async(play,usage)=>{
  for(const name of roster){
    assert.ok(Object.hasOwn(variants,name))
    const factory=variants[name]
    const actor=factory?{...base,jetty:{factory}}:base
    const jobs=modes.flatMap((mode,i)=>Object.entries(rivals).flatMap(([enemy,rival])=>
      pairs(actor,rival,seed+1000*i,n,mode,1500).map(job=>({...job,enemy}))))
    const rows=await play(jobs)
    rows.forEach((r,i)=>r.enemy=jobs[i].enemy)
    if(name==='Squall')control=rows
    const {w,l,d}=summarize(rows)
    const delta=interval(rows,control)
    const wins=Object.keys(rivals).map(enemy=>rows.filter(g=>g.enemy===enemy&&g.result===1).length)
    const margin=Math.round(rows.reduce((s,g)=>s+g.hp[0]-g.hp[1],0)/rows.length)
    console.log(name,w,l,d,wins,margin,delta)
    results[name]={factory,w,l,d,wins,margin,delta,results:rows.map(r=>r.result)}
    save('runs/s7/jetty-factory-'+stage+'.json',{seed,n,modes,rivals:Object.keys(rivals),usage,results})
  }
},stage==='screen'?2:3)
