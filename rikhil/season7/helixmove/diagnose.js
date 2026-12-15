import {read,save} from '../../season6/common.js'
import {Solstice} from '../solstice/recipe.js'
import {play} from './games.js'
export const child=name=>read('season7/'+name+'/local.json')
export const learn={Intercept:child('intercept'),Facets:read('models/facets.json')}
export const modes=['standard','arena','physics','open']
export function schedule(seed,n,conditions,bench){
 const jobs=[]
 for(const condition of conditions)for(const enemy of Object.keys(bench))for(let i=0;i<n;i++,seed++)
   for(const seat of [0,1])jobs.push({seed,seat,condition,enemy})
 return jobs
}
if(import.meta.main){
 const jobs=schedule(1500000000,4,modes,learn).map(q=>({...q,actor:'Solstice'}))
 const records=[]
 const usage=await play({Solstice:{...Solstice,helix:{probe:true}}},learn,1500,jobs,(g,i)=>{
   records[i]=g
   console.log(g.enemy,g.condition,g.seed,g.seat,g.result,g.ticks,...Object.values(g.sample))
 })
 save('runs/s7/helixmove-probe.json',{usage,records})
}
