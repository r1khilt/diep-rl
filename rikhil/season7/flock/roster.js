import {existsSync} from 'node:fs'
import {read,file} from '../../season6/common.js'
import {opponents} from '../league.js'
import {build} from '../builds.js'

// A bundled recipe stores each neural controller once. A full Series 07
// league snapshot can also be supplied as the final trainer argument.
export const recipe='season7/flock/teachers.json'
export function roster(path=existsSync(file(recipe))?recipe:'runs/s7/mix-in.json'){
  const data=read(path)
  const out={...opponents,Striker:{build:build(42,[2,7,7,7,7,1,2,0]),striker:{}}}
  if(data.players){
    Object.assign(out,data.players)
    for(const [k,w] of Object.entries(data.bench))if(typeof w==='object')out[k]=w
  }else{
    const brains={}
    for(const [k,b] of Object.entries(data.brains))brains[k]=typeof b==='string'?read(b).brain:b
    for(const [k,w] of Object.entries(data.teachers)){
      if(w.brain&&!brains[w.brain])throw Error('Missing brain for '+k)
      out[k]=w.brain?{...w,brain:brains[w.brain]}:w
    }
  }
  return out
}
