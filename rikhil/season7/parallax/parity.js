import {readFileSync} from 'node:fs'
import {dynamics,values} from './network.js'
import {recipe} from './config.js'
import {signature} from './shard.js'
const {network,x}=JSON.parse(readFileSync(0))
const step=dynamics(network)
const rows=x.map(v=>Float32Array.from(v))
const prediction=rows.map(v=>step(v).map(x=>Array.from(x)))
const scores=rows.map(v=>values(step,v,network.gamma,2,.008))
console.log(JSON.stringify({prediction,scores,hash:signature(recipe)}))
