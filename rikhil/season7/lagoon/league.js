import {trainingLines} from '../sundial/pressure.js'
import {design,run,save} from './run.js'
import {createHash} from 'node:crypto'
const all=trainingLines(),counts=new Map()
const keep=Object.entries(all).filter(([,w])=>{
  const id=w.build.tank,count=counts.get(id)??0
  counts.set(id,count+1)
  return count<([42,52].includes(id)?4:2)
})
const hashes=Object.fromEntries(keep.map(([key,w])=>[key,{tank:w.build.tank,
  sha256:createHash('sha256').update(JSON.stringify(w)).digest('hex')}]))
export function league(){
  return [2145700000,3,['open','clean','sampled','near','burst','loss'],Object.fromEntries(keep),design('repeat')[4]]
}
if(import.meta.main){
  console.log(Object.keys(hashes).length,counts)
  save('lines',hashes)
  if(process.argv[2]!=='inspect')run('league',league())
}
