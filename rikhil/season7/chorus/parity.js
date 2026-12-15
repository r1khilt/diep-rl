import {readFileSync} from 'node:fs'
import {compile} from '../memory/network.js'
const {network,batch}=JSON.parse(readFileSync(0))
console.log(JSON.stringify(batch.map(seq=>{
  const act=compile(network)
  return seq.map(x=>Array.from(act(Float32Array.from(x)).logits))
})))
