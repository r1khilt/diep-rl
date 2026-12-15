import {read} from '../../season6/common.js'
import {deploy} from '../lumen/playable.js'
import {actor} from '../spindrift/index.js'
import {writeFileSync,readFileSync} from 'node:fs'
export const Lumen=deploy('Lumen',read)
const assemble=items=>Object.fromEntries(Object.entries(items).map(([k,p])=>[k,actor(p)]))
export const primary=assemble({
  Crawl:{speed:1,turn:-.45},Hide:{speed:0,lead:.18},
  Tilt:{speed:2,turn:-.8,move:1},Shift:{speed:1,move:1,close:.22},
  Park:{speed:0,regen:1},Deep:{speed:2,regen:1,lead:.17},
  Rise:{speed:0,move:2},Pass:{speed:1,move:2,range:310}
})
export const feeds=['jitter','loss','burst']
const path=k=>new URL('./'+k+'.json',import.meta.url)
export const load=k=>JSON.parse(readFileSync(path(k)))
export const save=(k,v)=>writeFileSync(path(k),JSON.stringify(v))
export function schedule(seed,n,modes,bench){
 const list=[]
 for(let j=0;j<n;j++)for(const mode of modes)for(const enemy of Object.keys(bench)){
   for(const seat of [0,1])list.push({seed,seat,mode,enemy})
   seed++
 }
 return list
}
