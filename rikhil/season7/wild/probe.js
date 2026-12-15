import {withPool} from '../../season4/pool.js'
import {save} from '../../season6/common.js'
import {pairs,summarize,hp,brief} from '../league.js'
import {types} from '../builds.js'
import {Kestrel,opening} from './field.js'
const [stem='wild-probe',start='810010000',n='1',ids='22,28,43,55,54,49,34,44,14,23,48,52',patterns='0,1,2',cap='1500']=process.argv.slice(2)
if(!/^wild[\w.-]*$/.test(stem)||!Number.isInteger(+start)||!Number.isInteger(+n)||+n<1||+start<810000000||+start+(+n)>811000000)throw Error('Invalid probe schedule')
await withPool(async(play,usage)=>{
 const rows=[]
 for(const id of ids.split(',').map(Number)){
   const policies=patterns.split(',').map(i=>opening(id,+i))
   const games=await play(policies.flatMap(w=>pairs(w,Kestrel,+start,+n,'standard',+cap)))
   policies.forEach((w,i)=>{
     const samples=games.slice(i*2*n,(i+1)*2*n)
     const record=summarize(samples)
     const health=samples.reduce((s,g)=>s+g.hp[0]/hp(w)-g.hp[1]/hp(Kestrel),0)/samples.length
     rows.push({name:types[id].name,id,i,policy:w,record,health,records:samples.map(brief)})
     console.log(id,i,record.w,record.l,record.d,Math.round(health*100))
   })
   save('runs/s7/'+stem+'.json',{usage,rows})
 }
},Number(process.env.S4_MAX_WORKERS||2))
