import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {replay} from './learn.js'

export function bundle(config,previous){
  replay(config,previous,true)
  return {config,previous}
}
if(import.meta.main){
  const [name,path,checkpoint]=process.argv.slice(2)
  assert.match(name,/^venture-[a-z0-9-]+$/)
  const c=read(path)
  const packet=bundle(c.config??c,read(checkpoint))
  save('runs/s7/'+name+'-in.json',packet)
  console.log(name,packet.previous.history.length,packet.config.rounds)
}
