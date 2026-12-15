import {read,save} from '../../season6/common.js'
import {Equinox as pilot,roster} from '../equinox/recipe.js'
import {rng} from '../../sim/engine.js'
import {mutate} from '../wild/shards.js'
import {familyOf} from '../wild/field.js'
import {schedule} from './shard.js'
export const classes=['AutoGunner','Sprayer','Hybrid','Skimmer','Rocketeer','Destroyer','Annihilator']
export const conditions=['center','open','physics','short','sampled','half','burst','uneven']
export function opponents(reps,include=true,start=0){
  const result={}
  for(const [i,name] of classes.entries()){
    const w=roster[name]
    if(include)result[name]=w
    for(let j=0;j<reps;j++){
      const r=rng(1519000000+(start+j)*100+i)
      result[name+'V'+(start+j)]=mutate(w,familyOf(w.build.tank),r,.9)
    }
  }
  return result
}
export const stages={
  smoke:{seed:1510100000,bench:opponents(0),n:1,limit:850},
  guard:{seed:1510250000,bench:roster,n:2,limit:460,audit:true},
  audit:{seed:1510200000,bench:roster,n:1,limit:420,audit:true},
  pilot:{seed:1510300000,bench:opponents(2),n:4,limit:1050},
  train:{seed:1511000000,bench:opponents(8),n:24,limit:1350,parts:12},
  dev:{seed:1512000000,bench:opponents(4,false,20),n:8,limit:1500,parts:2}
}
export const packet=(name,part=0)=>({pilot,part,parts:1,conditions,...stages[name]})
if(import.meta.main){
  for(const stage of process.argv.slice(2)){
    if(!Object.hasOwn(stages,stage))throw Error('Unknown stage')
    for(let j=0;j<packet(stage).parts;j++){
      const c=packet(stage,j)
      const name='sextant-'+stage+'-'+j
      save('runs/s7/'+name+'-in.json',c)
      console.log(name,schedule(c).length,'paired prefixes')
    }
  }
}
