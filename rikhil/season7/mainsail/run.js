import {read,save} from '../../season6/common.js'
import {build} from '../builds.js'
import {play} from './games.js'
import assert from 'node:assert/strict'
export const eq=read('models/equinox.json')
export const modes=['standard','arena','physics','open']
export const screen={Baseline:null,Flip:{mode:'flip'},Assist:{mode:'command',k:-1},Resist:{mode:'command',k:1},
 Carry:{mode:'motion',k:-1},Brake:{mode:'motion',k:1},Center:{mode:'wall',k:1},Spin:{mode:'fixed',k:1}}
export const bench={Equinox:eq}
export function pilot(p){
 if(!p)return eq
 const {stats,...choice}=p
 if(!stats)return {...eq,mainsail:choice}
 return {...eq,build:build(42,stats),mainsail:{...choice,planning:eq.build}}
}
export async function run(name,variants,seed,n,limit,enemies=bench,conditions=modes){
 const slots=[]
 let next=seed
 for(const condition of conditions)for(const enemy of Object.keys(enemies))for(let j=0;j<n;j++,next++)
   for(const seat of [0,1])slots.push({seed:next,seat,condition,enemy})
 const players=Object.fromEntries(Object.entries(variants).map(([id,p])=>[id,pilot(p)]))
 const jobs=Object.keys(players).flatMap(actor=>slots.map(q=>({...q,actor})))
 const rows=Object.fromEntries(Object.keys(players).map(k=>[k,[]]))
 const usage=await play(players,enemies,limit,jobs,(r,i,u)=>{
   const actor=jobs[i].actor,{changes=0,windows=0,labels=0}=r.sample??{}
   rows[actor][i%slots.length]=[r.result,r.ticks,...r.hp,changes,windows,labels]
   if(u.jobs%slots.length===0){
     const g=rows[actor],tot=k=>Math.round(g.reduce((v,q)=>v+q[k],0))
     console.log(actor,u.jobs,u.ms,[1,0,-1].map(x=>g.filter(q=>q[0]===x).length),tot(2)-tot(3),tot(4),tot(5))
   }
 })
 assert.match(name,/^[a-z0-9-]+$/)
 save('runs/s7/mainsail-'+name+'.json',{seed,n,limit,conditions,variants,enemies:Object.keys(enemies),rows,usage})
}
if(import.meta.main)await run('screen',screen,1590000000,4,1000)
