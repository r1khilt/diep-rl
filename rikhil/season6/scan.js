import {quiet,tempo,trap,stats} from './quiet.js'
import {save} from './common.js'
const swap=(a,b)=>({...a,tempo:{...b.tempo,...Object.fromEntries(['distance','spin','period','pursuit','anchor','wall','evasion','margin','horizon','rhythm','retreat','reset','surge','push'].map(k=>[k,a.tempo[k]]))}})
const adjust=(a,over)=>({...a,tempo:{...a.tempo,...over}})
const hybrid=swap(tempo,trap)
const options={Hybrid:hybrid,Anchor:adjust(hybrid,{anchor:2.5,wall:3,pursuit:0}),Fence:adjust(hybrid,{anchor:1.8,spin:0,push:2,wall:2,distance:195}),Slide:adjust(trap,{spin:1.2,period:300,wall:2,anchor:1.2}),Tempo:tempo,Trap:trap}
const history=[]
for(const [name,p] of Object.entries(options)){
 const games=await quiet(Array.from({length:10},(_,i)=>({policies:[p,tempo],seat:i%2,seed:15000000+(i>>1),limit:1500})))
 history.push({name,p,...stats(games)})
 save('dashboard/s6-scan.json',{history,updated:Date.now()})
 console.log(name,stats(games))
}
