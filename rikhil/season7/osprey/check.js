import {run,model,child,survey,train} from './run.js'
import {save} from '../../season6/common.js'
import {interval} from '../stats.js'
const players={Late:child('osprey/escort').selected,Wind:child('osprey/select').selected,Early:survey.Early}
const enemies={...train,Solstice:model('solstice'),Tidal:model('tidal'),Atlas:model('atlas'),Maple:survey.Maple,Flank:survey.Flank}
export async function compare(name,players,seed,n,file){
const data=await run(name,players,seed,n,1200,enemies,['standard','arena','open','lag','physics'])
const parts={}
for(const [k,g] of Object.entries(data.rows))parts[k]=g.map(([result],i)=>{
 const enemy=data.enemies[Math.floor(i/(2*n))%data.enemies.length]
 return {result,enemy,seed:data.seed+Math.floor(i/2),seat:i%2,condition:enemy+'/'+data.conditions[Math.floor(i/(2*n*data.enemies.length))]}
})
for(const [k,g] of Object.entries(parts)){
 console.log(k,interval(g,parts.Early,4000,1646000000))
 for(const e of data.enemies)console.log(e,[1,0,-1].map(x=>g.filter(q=>q.enemy===e&&q.result===x).length))
}
save('runs/s7/osprey-'+file+'.json',{players,data})
}
if(import.meta.main)await compare('check',players,1645000000,6,'report')
