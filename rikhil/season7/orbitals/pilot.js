import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {recipe} from './config.js'
import {collect} from './shard.js'
const dir='season7/orbitals/work/'
if(import.meta.main){
  const phase=process.argv[2]
  assert.ok(['smoke','1','2'].includes(phase))
  const c=recipe(phase==='smoke'?'smoke':'pilot',phase==='2'?2:1,phase==='2'?read(dir+'fit1.json'):null)
  save(dir+'config'+phase+'.json',c)
  const shard=await collect(c,0,c.starts)
  save(dir+'part'+phase+'.json',shard)
}
