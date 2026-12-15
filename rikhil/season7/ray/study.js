import {train,transfer,Strand,game,load,write} from './setup.js'
import {play} from './guide.js'
const travel=load('travel').arms
const base={range:160,wings:5,bound:4,blend:1,iterate:true}
const guides=[null,...[{}, {iterate:false},{bound:.35},{wings:2},{range:400},{move:1.75},{move:.9,wings:-1},{linear:.65},{blend:.55,bound:.6}].map(p=>({guide:{...base,...p}})),{guide:base,steer:travel[11]},{guide:base,steer:travel[5]}]
const focus=[null,...[{}, {bound:.22},{bound:.48},{bound:.35,move:.9},{wings:2,bound:.35},{fast:6.35},{fast:6.35,move:.9},{fast:7.1,bound:.5,blend:.7},{fast:6,bound:.25,range:420}].map(p=>({guide:{...base,bound:.35,...p}})),
 {steer:travel[11]},{steer:travel[5]}]
const cut=travel[11]
const chase=[null,...[{}, {lead:90},{lead:36},{cut:160},{cut:480},{cut:0},{view:0},{trust:80},{gap:.65,risk:40},{drive:1.5,lead:90,cut:440}].map(q=>({minSide:3900,steer:{...cut,...q}})),
 {minSide:3900,steer:cut,guide:focus[5].guide},{minSide:3900,steer:cut,guide:focus[8].guide}]
const id=process.argv[2]
if(id==='freeze'){
 const data=load('chase')
 const best=data.arms.map((a,i)=>({a,total:data.rows.reduce((s,r)=>s+r.out[i][0],0)})).sort((a,b)=>b.total-a.total)[0]
 write('local',best.a)
 process.exit(0)
}
const selected=['primary','transfer'].includes(id)?[null,load('local')]:[]
const spec={primary:[1792702400,40,train,selected],transfer:[1792703400,20,transfer,selected],chase:[1792701800,20,train,chase],focus:[1792701400,10,train,focus],guide:[1792701100,6,train,guides]}
const [baseSeed,n,roster,arms]=spec[id]
let seed=baseSeed
const rows=[],start=performance.now()
for(let i=0;i<n;i++)for(const mode of id==='chase'?['open','clean']:['center','arena','open','physics','clean'])for(const [enemy,actor] of Object.entries(roster)){
 for(const seat of [0,1]){
   const job={seed,seat,mode,enemy}
   const out=arms.map(p=>game(Strand,actor,job,(a,side)=>play(p,side,a)))
   rows.push({job,out})
 }
 seed++
 if(rows.length%10===0){
   write(id,{arms,rows})
   console.log(rows.length,Math.round((performance.now()-start)/1000),arms.map((_,i)=>rows.reduce((s,r)=>s+r.out[i][0],0)))
 }
}
