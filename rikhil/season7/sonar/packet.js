import {read,save} from '../../season6/common.js'
import {Beacon,Polar,Facets,modes} from '../facets/panel.js'
import {tactics} from './panel.js'
import {createHash} from 'node:crypto'

export function packet(i){
 const smoke=i==='smoke'
 if(!smoke&&![0,1,2,3].includes(i))throw Error('Unexpected shard')
 const agent=k=>({...Beacon,sonar:read('season7/sonar/sonar-scale-'+k+'.json')})
 const actors={Sonar:agent('full'),Mean:agent('mean'),Frame:agent('frame'),Facets,Glint:Beacon,Polar}
 const n=smoke?1:8,limit=smoke?90:1500,tasks=[]
 let seed=smoke?1425000000:1424000000+i*512
 for(const condition of smoke?['burst']:modes)for(const enemy of smoke?['Ranger','Booster']:Object.keys(tactics)){
   tasks.push({condition,enemy,seed})
   seed+=n
 }
 return {actors,tactics,n,limit,tasks}
}
export const digest=q=>createHash('sha256').update(JSON.stringify(q)).digest('hex')
if(import.meta.main){
 for(const i of [0,1,2,3,'smoke']){
   const q=packet(i),path='runs/s7/sonar-scale-'+i+'-in.json'
   save(path,q)
   console.log(path,digest(q))
 }
}
