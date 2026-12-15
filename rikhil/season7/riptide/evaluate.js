import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {pool} from '../lee/panel.js'
import {hash} from '../population/population.js'
import {replication} from '../gauntlet/challenge.js'
import {schedule} from '../gauntlet/field.js'
import {compact} from '../gauntlet/run.js'
import {hard} from '../beacon/recipe.js'
import {Jetty,Beacon} from './screen.js'

export const panel=replication(2)
export const references={Jetty,Beacon}
const kit=name=>read('season7/'+name+'.json')
export const extra={Intercept:kit('intercept/local'),Flip:kit('adapt/flip'),Cover:hard.Cover,
  Duelist:hard.Duelist,Formation:hard.Formation,Sail:kit('typhoon/sail'),Maple:hard.Maple,Snare:hard.Snare}
const maps=['standard','open','arena','danny']
const games=(enemy,rival,seed,map,mode,n)=>Array.from({length:n*2},(_,j)=>
  ({seed:seed+(j>>1),seat:j%2,map,mode,enemy,rival,limit:1500}))
export function plan(name){
  const boards={gauntlet:schedule(panel),
    outside:Object.entries(extra).flatMap(([enemy,rival],i)=>['clean','combined'].flatMap((mode,j)=>
      games(enemy,rival,1902950000+i*1000+j*100,maps[i%4],mode,8)))}
  if(name==='Riptide')boards.direct=Object.entries(references).flatMap(([enemy,rival],i)=>maps.flatMap((map,j)=>
    games(enemy,rival,1902960000+i*1000+j*100,map,'clean',32)))
  return boards
}
export function manifest(name,player){
  const boards=Object.fromEntries(Object.entries(plan(name)).map(([k,v])=>[k,v.map(({rival,...job})=>job)]))
  return {name,player:hash(player),gauntlet:panel.manifest.lock,schedule:hash(boards),
    opponents:Object.fromEntries(Object.entries({...references,...extra}).map(([k,p])=>[k,hash(p)]))}
}
if(import.meta.main){
  const actors=process.argv[2]==='controls'?references:{Riptide:read('models/riptide.json')}
  await pool(async(play,usage)=>{
    for(const [name,player] of Object.entries(actors)){
      const lock=manifest(name,player),results={}
      if(name==='Riptide')assert.deepEqual(lock,read('season7/riptide/lock.json'))
      for(const [board,jobs] of Object.entries(plan(name))){
        const {rows}=await play({rows:player},jobs)
        results[board]=compact(jobs,rows)
        console.log(name,board,usage)
        const body={lock,results}
        save('runs/s7/riptide-'+name+'.json',{...body,digest:hash(body)})
      }
    }
  })
}
