import {read} from '../../../season6/common.js'
import {game} from '../../lagoon/game.js'
import {lagoon} from '../../strand/playable.js'
import {equip} from '../../pulsar/index.js'
import {deploy} from '../../lumen/playable.js'
import {writeFileSync,readFileSync} from 'node:fs'
export const Vortex=read('models/vortex.json'),Haven2=read('models/haven2.json')
export const Strand=lagoon(Vortex,read('season7/lagoon/local.json'),true)
export const Guard=equip(Strand,{}),Lumen=deploy('Lumen',read)
export const peers={Strand,Haven2,Vortex,Guard}
export const save=(k,v)=>writeFileSync(new URL(k+'.json',import.meta.url),JSON.stringify(v))
export const load=k=>JSON.parse(readFileSync(new URL(k+'.json',import.meta.url)))
export function tasks(seed,n,bench=peers,modes=['center','open','arena','clean']){
 const rows=[]
 for(let i=0;i<n;i++)for(const mode of modes)for(const enemy of Object.keys(bench)){
   for(const seat of [0,1])rows.push({seed,seat,mode,enemy})
   seed++
 }
 if(seed>2007300000||rows[0].seed<2007000000)throw Error('seed range')
 return rows
}
export const wdl=a=>[1,0,-1].map(v=>a.filter(x=>x[0]===v).length)
export function run(name,list,arms,bench=peers){
 const rows=[]
 for(const t of list){
  rows.push([t,Object.fromEntries(Object.entries(arms).map(([id,[p,wrap]])=>[id,game(p,bench[t.enemy],t,wrap)]))])
  if(rows.length%16===0||rows.length===list.length){
   save(name,rows)
   console.log(name,rows.length,Object.keys(arms).map(id=>wdl(rows.map(q=>q[1][id]))))
  }
 }
}
if(import.meta.main)run('base',tasks(2007000000,2),{Strand:[Strand],Guard:[Guard],Lumen:[Lumen]})
