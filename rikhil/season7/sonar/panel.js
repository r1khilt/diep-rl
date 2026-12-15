import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {Beacon,Polar,Facets,roster,modes} from '../facets/panel.js'
import {compact} from '../ripple/report.js'
import {play} from './games.js'

const agent=k=>({...Beacon,sonar:read('season7/sonar/sonar-'+k+'.json')})
export const Sonar=agent('full')
const actors={Sonar,Mean:agent('mean'),Frame:agent('frame'),Facets,Glint:Beacon,Polar}
const foes=['Ranger','Assassin','Triplet','Booster','OctoTank','TripleTwin','Fighter','Twin']
export const tactics=Object.fromEntries(foes.map(k=>{
 const w=roster[k]
 return [k,{...w,wild:{...w.wild,gap:w.wild.gap*.7,orbit:1.2,turn:13,chase:1.4}}]
}))
if(import.meta.main){
 const n=Number(process.argv[2]??2),limit=1500,tasks=[],rows=[]
 let seed=Number(process.argv[3]??1421000000)
 assert.ok(Number.isSafeInteger(n)&&n>=1&&Number.isSafeInteger(seed)&&seed>=1421000000&&seed+n*modes.length*foes.length<=1430000000)
 for(const condition of modes)for(const enemy of foes){
   tasks.push({condition,enemy,seed})
   for(let j=0;j<n;j++,seed++)for(const seat of [0,1])rows.push({condition,enemy,seed,seat})
 }
 const jobs=Object.keys(actors).flatMap(actor=>rows.map(q=>({...q,actor})))
 const records=Object.fromEntries(Object.keys(actors).map(k=>[k,[]]))
 const usage=await play(actors,tactics,limit,jobs,(g,i,u)=>{
   records[jobs[i].actor][i%rows.length]=g
   if(u.jobs%256===0)console.log(u)
 })
 save('runs/s7/sonar-panel.json',{...compact({n,tasks,records,usage}),limit})
 console.log(usage)
}
