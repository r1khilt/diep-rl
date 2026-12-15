import {save} from '../../season6/common.js'
import {actors,roster,modes} from '../facets/panel.js'
import {play} from './games.js'
import {compact} from '../ripple/report.js'
import assert from 'node:assert/strict'

export const target=['Hunter','Predator']
export const halo=haloaim=>({...actors.Facets,haloaim})
export const baselines={Facets:actors.Facets,Solstice:actors.Glint,Polar:actors.Polar}
export const variants={learn:{},pursuit:{steer:true},protect:{steer:true,parry:true},
 sweep:{steer:true,slide:2,turn:21,avoid:6},rush:{steer:true,drive:5,slide:0,avoid:0},
 dodge:{steer:true,slide:1.7,turn:45,avoid:13,margin:24},deflect:{parry:true}}
export const models=spec=>Object.fromEntries(Object.entries(spec).map(([k,p])=>[k,halo(p)]))
export async function trial({seed,n,conditions=modes,enemies=target,players,limit=1500,bench=roster}){
 assert.ok(Number.isInteger(n)&&n>0&&seed>=1480000000&&seed+n*conditions.length*enemies.length<=1490000000)
 const tasks=[]
 for(const condition of conditions)for(const enemy of enemies){
   tasks.push({condition,enemy,seed})
   seed+=n
 }
 const slots=tasks.flatMap(t=>Array.from({length:n*2},(_,i)=>({...t,seed:t.seed+(i>>1),seat:i%2})))
 const ids=Object.keys(players),records={},activity={}
 const jobs=ids.flatMap(actor=>slots.map(t=>({...t,actor})))
 for(const id of ids){records[id]=[];activity[id]={detected:0,changed:0}}
 const usage=await play(players,bench,limit,jobs,(g,i,u)=>{
   const id=jobs[i].actor
   records[id][i%slots.length]=g
   if(g.sample?.trigger!=null)activity[id].detected++
   if(g.sample?.changes)activity[id].changed++
   if(u.jobs%slots.length===0)console.log(u.jobs,u.ticks,u.ms,id,activity[id],
     records[id].reduce((v,r)=>v+(r.result+1)/2,0)/slots.length)
 })
 return {...compact({n,tasks,records,usage}),limit,activity}
}
if(import.meta.main){
 const data=await trial({seed:1480100000,n:2,conditions:['standard','arena','open','lag'],players:{Facets:actors.Facets,...models(variants)}})
 save('runs/s7/haloaim-screen.json',{...data,variants})
}
