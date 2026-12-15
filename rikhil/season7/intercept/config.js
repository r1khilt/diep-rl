import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
const model=k=>read('models/'+k+'.json'),s7=k=>read('season7/'+k+'.json')
export function recipe(size='pilot'){
  const pilot=s7('breakwater/safe-still')
  const train={SafeStill:pilot,Tidal:model('tidal'),Cover:s7('phase/cover'),Duelist:s7('duelist/local')}
  const held={Flow:s7('undertow/flow'),Current:s7('current/local'),Shadow:s7('duelist/shadow'),Squall:model('squall')}
  const scale={smoke:[1180000100,8,280],pilot:[1180200000,128,720],full:[1181000000,24576,960]}[size]
  assert.ok(scale)
  const [seed,starts,limit]=scale
  return {version:1,size,seed,starts,limit,pilot,train,held,modes:['standard','physics','arena','open']}
}
if(import.meta.main){
  const c=recipe(process.argv[2])
  save('runs/s7/intercept-'+c.size+'-in.json',c)
}
