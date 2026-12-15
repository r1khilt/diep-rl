import {readFileSync} from 'node:fs'
import {spec} from './config.js'
import {signature} from './shard.js'
import {compile} from './index.js'
const {model,x}=JSON.parse(readFileSync(0))
const score=compile(model)
console.log(JSON.stringify({hash:signature(spec),train:Object.keys(spec.train),held:Object.keys(spec.held),scores:x.map(score)}))
