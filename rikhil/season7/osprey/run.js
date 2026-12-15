import {read,save} from '../../season6/common.js'
import {play} from './games.js'
import {roster} from '../facets/panel.js'
import assert from 'node:assert/strict'
export const model=k=>read('models/'+k+'.json')
export const child=k=>read('season7/'+k+'.json')
export const train={Equinox:model('equinox')}
export const survey={Early:child('pincer/early'),Factory:child('quay/balanced'),Maple:model('maple'),
 Corral:child('corral/local'),Flank:child('flank/local')}
for(const k of ['Hunter','Ranger','Predator','Assassin','AutoTrapper','GunnerTrapper','Overtrapper','Skimmer','Sprayer','Triplet','PentaShot','OctoTank','Rocketeer','AutoGunner','Stalker','Fighter','Battleship'])survey[k]=roster[k]
export async function run(name,players,seed,n,limit,enemies=train,conditions=['standard','arena','open','lag'],quiet=false){
 assert.match(name,/^[a-z0-9-]+$/)
 const slots=[]
 let next=seed
 for(const condition of conditions)for(const enemy of Object.keys(enemies))for(let j=0;j<n;j++,next++)
   for(const seat of [0,1])slots.push({seed:next,seat,condition,enemy})
 const jobs=Object.keys(players).flatMap(actor=>slots.map(q=>({...q,actor})))
 const rows=Object.fromEntries(Object.keys(players).map(k=>[k,[]]))
 const usage=await play(players,enemies,limit,jobs,(r,i,u)=>{
   const actor=jobs[i].actor
   rows[actor][i%slots.length]=[r.result,r.ticks,...r.hp]
   if(u.jobs%slots.length===0&&!quiet){
     const g=rows[actor],tot=k=>Math.round(g.reduce((v,q)=>v+q[k],0))
     console.log(actor,u.jobs,u.ms,[1,0,-1].map(x=>g.filter(q=>q[0]===x).length),tot(2)-tot(3))
   }
 })
 const data={seed,n,limit,conditions,enemies:Object.keys(enemies),rows,usage}
 save('runs/s7/osprey-'+name+'.json',data)
 return data
}
if(import.meta.main)await run('survey',survey,1640000000,2,750,train,['standard','open','lag'])
