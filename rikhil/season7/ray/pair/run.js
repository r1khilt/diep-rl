import {train,transfer,game,Strand,write,load} from '../setup.js'
import {paired} from './index.js'
const defaults={margin:.08,lead:.5,range:520,tolerance:.45,age:15,shot:0,wings:5}
const options=[null,...[{}, {margin:.22},{margin:.015},{shot:.6},{shot:1.5,margin:.18},{wings:2},{age:60,tolerance:1.3,range:380},{lead:0,margin:.05},{lead:1,range:700}].map(p=>({...defaults,...p}))]
const id=process.argv[2]
const [base,n,roster]=({screen:[1792704600,10,train],confirm:[1792705400,30,train],cross:[1792706200,15,transfer]})[id]
const arms=id==='screen'?options:[null,load('pair/local')]
const rows=[],start=performance.now()
let seed=base
for(let i=0;i<n;i++)for(const mode of ['center','arena','open','physics','clean'])for(const [enemy,actor] of Object.entries(roster)){
 for(const seat of [0,1]){
   const job={seed,seat,mode,enemy}
   const out=arms.map(p=>game(Strand,actor,job,a=>p?paired(p,a):a))
   rows.push({job,out})
 }
 seed++
 if(rows.length%10===0){
   write('pair/'+id,{arms,rows})
   console.log(rows.length,Math.round((performance.now()-start)/1000),arms.map((_,i)=>rows.reduce((s,r)=>s+r.out[i][0],0)))
 }
}
