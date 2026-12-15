import {focus,league} from '../../zenith/recipe.js'
import {accelerate} from '../../zenith/quick.js'
import {read} from '../../../season6/common.js'
import {playable} from '../azimuth/playable.js'
import {game} from '../../lagoon/game.js'
import {writeFileSync,readFileSync} from 'node:fs'
import {field} from '../../strand/study.js'
export const Linear=playable('AzimuthLinear',read),Press=accelerate(focus.HeliosPress)
export const baseline={Linear:[Linear],Press:[Press]}
export const save=(k,v)=>writeFileSync(new URL(k+'.json',import.meta.url),JSON.stringify(v))
export const load=k=>JSON.parse(readFileSync(new URL(k+'.json',import.meta.url)))
export const classes=[52,12,49,20,32,39,43,2]
export const historic=Object.fromEntries(Object.entries(field).filter(([,p])=>classes.includes(p.build.tank)))
export const groups=Object.fromEntries(classes.map(k=>[k,Object.entries(league).filter(([,p])=>p.build.tank===k)]))
export const train={...historic,...Object.fromEntries(classes.flatMap(k=>groups[k].slice(0,1)))}
export const modes=['center','open','arena','clean']
export function tasks(seed,n,bench,conditions=modes){
 const list=[]
 for(let i=0;i<n;i++)for(const mode of conditions)for(const enemy of Object.keys(bench)){
  for(const seat of [0,1])list.push({seed,seat,mode,enemy})
  seed++
 }
 if(seed>2009000000||list[0].seed<2008800000)throw Error('seed range')
 return list
}
export const wdl=a=>[1,0,-1].map(v=>a.filter(x=>x[0]===v).length)
export function run(name,list,arms,bench){
 const rows=[]
 for(const t of list){
  rows.push([t,Object.fromEntries(Object.entries(arms).map(([id,[p,wrap]])=>[id,game(p,bench[t.enemy],t,wrap)]))])
  if(rows.length%24===0||rows.length===list.length){
   save(name,rows)
   console.log(name,rows.length,Object.keys(arms).map(id=>wdl(rows.map(q=>q[1][id]))))
  }
 }
}
export const scout=tasks(2008800000,1,train)
if(import.meta.main){
 console.log(Object.entries(train).map(([k,v])=>[k,v.build.tank]),Object.entries(groups).map(([k,v])=>[k,v.length]))
 run('base',scout,baseline,train)
}
