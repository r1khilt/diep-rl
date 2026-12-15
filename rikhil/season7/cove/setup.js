import {read} from '../../season6/common.js'
import {readFileSync,writeFileSync} from 'node:fs'
import {trainingLines} from '../sundial/pressure.js'
import {builds} from '../lagoon/build.js'
export const path=k=>new URL('./'+k+'.json',import.meta.url)
export const load=k=>JSON.parse(readFileSync(path(k)))
export const save=(k,v)=>writeFileSync(path(k),JSON.stringify(v))
export const {One,Two}=builds
export const School=read('season7/school/local.json')
export const lines=Object.fromEntries(Object.entries(trainingLines()).filter(([,w])=>w.build.tank===52))
export const [General,Champion,League,Class,Reserve]=Object.values(lines)
export const regular=['center','arena','open','physics','clean']
export const half=['near','far','half','sampled']
export const mixed=['short','jitter','burst','uneven','loss']
export function schedule(seed,n,modes,bench){
  const rows=[]
  for(let i=0;i<n;i++)for(const mode of modes)for(const enemy of Object.keys(bench)){
    for(const seat of [0,1])rows.push({seed,seat,enemy,mode})
    seed++
  }
  return rows
}
