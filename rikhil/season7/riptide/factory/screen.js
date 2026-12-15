import {read,save} from '../../../season6/common.js'
import {pairs,summarize} from '../../league.js'
import {withPool} from '../../../season4/pool.js'
import {interval} from '../../stats.js'

const Jetty=read('models/jetty.json'),Squall=read('models/squall.json')
const rivals={Veer:read('season7/gauntlet/counters/veer.json'),Quay:read('season7/quay/balanced.json')}
export const variants={
  Run:{gap:550,rush:1,avoid:3,repel:1.5,orbit:.5,turn:32},
  Back:{gap:900,repel:1,avoid:1.2,orbit:1,wall:1},
  Circle:{gap:400,orbit:1.5,turn:80,avoid:1.5,cut:0,wall:.4},
  Rush:{gap:45,rush:1.5,avoid:.35,body:.35},
  Dodge:{gap:80,avoid:1.5,body:.45},
  Slip:{gap:260,orbit:.35,turn:15,avoid:2.2,slack:6,body:.8},
  Push:{gap:60,rush:1,orbit:.22,avoid:.15,body:.16,off:2,cut:.9},
  Glide:{gap:100,orbit:.4,turn:8,avoid:.6,body:.35,repel:.45,cut:.2},
  Surf:{gap:360,orbit:.2,turn:7,avoid:4,body:1.5,repel:.65},
  Avoid:{gap:250,avoid:8,body:3,repel:.3,horizon:24,slack:8},
}
const drives={
  Rush:variants.Rush,
  Direct:{gap:40,avoid:0,body:0,cut:.65},
  Head:{gap:40,avoid:.12,body:.1,cut:.4},
  Arc:{gap:40,avoid:.16,body:.06,cut:.85,orbit:.18,turn:8},
  Burst:{gap:100,avoid:.27,body:.18,cut:.65,horizon:13,off:1.3},
  Guard:{gap:130,avoid:.24,body:.1,cut:.65,horizon:21,slack:-12},
  Chase:{gap:60,avoid:.21,body:.1,cut:.28,orbit:.15,turn:28},
}
Object.assign(variants,drives)
const aims={
  Basic:{},
  Body:{minion:.22,lead:.76,block:.75},
  Clear:{minion:.65,block:2.2},
  Wide:{width:54,lead:.83,near:1.45,minion:.52,block:1.55},
  Defend:{width:40,lead:.8,minion:.42,block:4},
  Spare:{minion:.2,block:.95,tie:.25},
  Precise:{width:19,lead:.75,minion:.4,unitLead:.72,block:1.6},
  Slow:{lead:.45,minion:.45,block:1.8,unitLead:.62},
  Fast:{lead:1.02,minion:.48,block:1.8,unitLead:.88},
  Medic:{minion:.7,near:1.5,block:3,unitLead:.5}
}
for(const [name,aim] of Object.entries(aims))variants[name]={...variants.Head,aim}
const sight={
  Wall:{seek:780,limit:460},
  Vertical:{seek:2500,limit:470},
  Short:{seek:500,limit:360},
  Trace:{seek:650,limit:435,off:2,slack:-4},
  Sight:{seek:5000,limit:300,off:2.4},
  Stable:{seek:1600,limit:440,cut:.1,avoid:.03,off:2},
  Near:{seek:200,limit:390,cut:.8},
  Keep:{seek:1000,limit:430,orbit:.14,turn:8,cut:.83,off:1.45}
}
for(const [name,p] of Object.entries(sight))variants[name]={...variants.Head,...p}
const predictions={
  Ahead:{},Blend:{weight:.5},Flat:{dodge:0},Cross:{weight:.75,wiggle:.05},
  Pulse:{weight:.25,wiggle:.09},Shadow:{weight:.25},Wild:{weight:1.3,pace:6},
  Follow:{weight:0,lead:.7},Steady:{weight:.72,dodge:3,lead:.49}
}
for(const [name,forecast] of Object.entries(predictions))variants[name]={...variants.Head,forecast}
const refine={
  Pulse:variants.Pulse,
  Cross:variants.Cross,
  Blend:variants.Blend,
  ArcPulse:{...variants.Arc,forecast:predictions.Pulse},
  ArcCross:{...variants.Arc,forecast:predictions.Cross},
  VerticalPulse:{...variants.Near,forecast:predictions.Pulse},
  Control:{...variants.Head,forecast:{weight:0,wiggle:.09}},
  Soft:{...variants.Head,forecast:{weight:.43,wiggle:.06}},
  Lateral:{...variants.Head,forecast:{weight:.45,wiggle:.12}},
}
Object.assign(variants,refine)
const smooth={
  Blend:variants.Blend,Cross:variants.Cross,
  Exact:{...variants.Head,forecast:{weight:.75,stride:1}},
  Half:{...variants.Head,forecast:{weight:.5,stride:1}},
  Precision:{...variants.Head,forecast:{weight:.72,stride:1,wiggle:.045,scale:true}},
  Space:{...variants.Head,forecast:{weight:.6,wiggle:.065,scale:true}},
  Sway:{...variants.Near,forecast:{weight:.67,stride:2}},
  Vision:{...variants.Trace,forecast:predictions.Blend},
  Route:{...variants.Keep,forecast:predictions.Cross},
  Echo:{...variants.Head,forecast:{weight:.8,stride:2,dodge:10,lead:.62,wiggle:.023}},
}
Object.assign(variants,smooth)
export const pages={
  first:[1902850100,3,['open','standard'],'Run Back Circle Rush Dodge Slip Push Glide Surf Avoid'.split(' ')],
  drive:[1902851000,5,['open','standard'],Object.keys(drives)],
  aim:[1902852000,4,['open','standard'],['Head',...Object.keys(aims)]],
  sight:[1902853000,8,['open'],['Head',...Object.keys(sight)]],
  predict:[1902854000,5,['open','standard'],['Head',...Object.keys(predictions)]],
  refine:[1902855000,6,['open','standard'],Object.keys(refine)],
  smooth:[1902856000,6,['open','standard'],Object.keys(smooth)],
  select:[1902860000,10,['open','standard','arena'],['Echo','Blend','Precision','Route','Space']],
  check:[1902870000,48,['open','standard','arena'],['Echo','Squall']],
}
if(import.meta.main){
  const stage=process.argv[2]??'first'
  const [seed,n,modes,roster]=pages[stage]
  const results={}
  let control
  await withPool(async(play,usage)=>{
    for(const name of ['Jetty',...roster]){
      const factory=variants[name]
      const actor=name==='Jetty'?Jetty:name==='Squall'?Squall:{...Jetty,riptide:{factory}}
      const jobs=modes.flatMap((mode,i)=>Object.entries(rivals).flatMap(([enemy,rival])=>
        pairs(actor,rival,seed+100*i,n,mode,stage==='first'?850:1500).map(job=>({...job,enemy}))))
      const rows=await play(jobs)
      rows.forEach((r,i)=>r.enemy=jobs[i].enemy)
      if(name==='Jetty')control=rows
      const {w,l,d}=summarize(rows)
      const delta=interval(rows,control)
      const wins=Object.keys(rivals).map(enemy=>rows.filter(g=>g.enemy===enemy&&g.result===1).length)
      const margin=Math.round(rows.reduce((s,g)=>s+g.hp[0]-g.hp[1],0)/rows.length)
      console.log(name,w,l,d,wins,margin,(delta.mean*100).toFixed(1))
      results[name]={factory,w,l,d,wins,margin,delta,results:rows.map(r=>r.result)}
      save('runs/s7/riptide-factory-'+stage+'.json',{seed,n,modes,rivals:Object.keys(rivals),usage,results})
    }
  },3)
}
