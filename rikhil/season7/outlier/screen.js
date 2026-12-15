import {withPool} from '../../season4/pool.js'
import {read,save} from '../../season6/common.js'
import {job,summarize} from '../league.js'
import {Equinox} from '../equinox/recipe.js'
import {types} from '../builds.js'
export const wild=read('season7/wild/first-wave.json').roster
export const train={Equinox,Orbitals:read('season7/orbitals/local.json')}
export const modes=['standard','physics','arena','open']
if(import.meta.main){
 const roster=Object.entries(wild).filter(([id])=>[12,25,49,32,44,54,43,23,52,28,55,39,14,24,48,2].includes(+id))
 const records={}
 const usage=await withPool(async play=>{
   for(const [id,w] of roster){
     const games=await play(modes.flatMap((mode,i)=>Object.values(train).flatMap((b,j)=>[0,1].map(s=>job(w,b,1520000000+2*i+j,s,mode)))))
     records[id]=summarize(games)
     const {w:wins,l,d}=records[id]
     console.log(id,types[id].name,wins,l,d)
   }
 },2)
 save('season7/outlier/screen.json',{usage,records})
}
