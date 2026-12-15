// This schedule is fixed before selecting the Jetty settings. The two
// reference policies can run independently of the development search.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {pool} from '../lee/panel.js'
import {hash} from '../population/population.js'
import {schedule} from '../gauntlet/field.js'
import {replication} from '../gauntlet/challenge.js'
import {compact} from '../gauntlet/run.js'
import {hard} from '../beacon/recipe.js'
import {Squall,Beacon} from './search.js'

export const references={Squall,Beacon}
export const panel=replication(1)
const {Cover,Duelist,Formation,Snare,Maple,Breach}=hard
export const transfer={Cover,Duelist,Formation,Snare,Maple,Breach}
const maps=['standard','open','arena','danny']
const make=(enemy,rival,seed,map,mode,n)=>Array.from({length:2*n},(_,j)=>
  ({enemy,rival,seed:seed+(j>>1),seat:j%2,map,mode,limit:1500}))
export function duels(){
  return Object.entries(references).flatMap(([name,actor],i)=>maps.flatMap((map,j)=>
    make(name,actor,1902600000+i*10000+j*100,map,'clean',24)))
}
export function extra(){
  return Object.entries(transfer).flatMap(([name,actor],i)=>['clean','short'].flatMap((mode,j)=>
    make(name,actor,1902500000+i*1000+j*100,maps[i%4],mode,8)))
}
export function plan(name){
  const sets={gauntlet:schedule(panel),extra:extra()}
  if(name==='Jetty')sets.direct=duels()
  return sets
}
export function registration(name,player){
  const settings=Object.fromEntries(Object.entries(plan(name)).map(([key,jobs])=>
    [key,jobs.map(({rival,...job})=>job)]))
  return {name,player:hash(player),panel:panel.manifest.lock,schedule:hash(settings),
    opponents:Object.fromEntries(Object.entries({...references,...transfer}).map(([k,p])=>[k,hash(p)]))}
}
if(import.meta.main){
  const actors=process.argv[2]==='controls'?references:{Jetty:read('models/jetty.json')}
  await pool(async(play,usage)=>{
    for(const [name,player] of Object.entries(actors)){
      const lock=registration(name,player),results={}
      if(name==='Jetty'){
        const expected=read('season7/jetty/lock.json')
        assert.deepEqual({...lock,search:hash(read('season7/jetty/selection.json'))},expected)
      }
      for(const [field,jobs] of Object.entries(plan(name))){
        const {rows}=await play({rows:player},jobs)
        results[field]=compact(jobs,rows)
        console.log(name,field,usage)
      }
      const body={lock,results}
      save('runs/s7/jetty-'+name+'.json',{...body,digest:hash(body)})
    }
  })
}
