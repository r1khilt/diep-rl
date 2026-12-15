import {train,transfer,Strand,game,load,write} from './setup.js'
import {createRay} from './index.js'
const defaults={memory:16,close:180,unit:1.8,width:74,risk:92,drive:1,trust:30,stay:12,repeat:4,view:1.4}
const candidates=[null,...[{}, {risk:35},{risk:220},{trust:110},{trust:55,drive:.2,unit:.5},{trust:10,stay:65,repeat:9},{risk:120,unit:5},{drive:1.5,risk:55,trust:0,view:3},{close:420,width:110,trust:10}].map(q=>({...defaults,...q}))]
const second=[null,...[{}, {lead:45},{lead:70,cut:260},{lead:46,cut:420},{gap:.55},{gap:-.55},{view:0,lead:42},{width:76,trust:35,risk:35,lead:50,close:220},{lead:0,repeat:2,stay:0},{unit:.2,risk:110,stay:0},{risk:0,drive:1,stay:0,lead:60,cut:320},{risk:55,unit:4,drive:.5,view:2,lead:32}].map(q=>({...candidates[9],memory:40,padding:88,...q}))]
const id=process.argv[2]
const spec={
 travel:[1792700500,8,train,second],
 screen:[1792700100,4,train,candidates],
}
const [base,n,roster,arms]=spec[id]
const rows=[],start=performance.now()
let seed=base
for(let i=0;i<n;i++)for(const mode of ['center','arena','open','physics','clean'])for(const [enemy,actor] of Object.entries(roster)){
 for(const seat of [0,1]){
   const job={seed,seat,mode,enemy}
   const out=arms.map(p=>game(Strand,actor,job,(a,side)=>p?createRay(p,side,a):a))
   rows.push({job,out})
 }
 seed++
 if(rows.length%10===0){
   write(id,{arms,rows})
   console.log(rows.length,Math.round((performance.now()-start)/1000),arms.map((_,i)=>rows.reduce((s,r)=>s+r.out[i][0],0)))
 }
}
