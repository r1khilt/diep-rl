import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
const model=k=>read('models/'+k+'.json'),s7=k=>read('season7/'+k+'.json')
export function recipe(size='pilot',wave=1,previous=null){
  const pilot=s7('intercept/local')
  const train={Intercept:pilot,Current:s7('current/local'),SafeStill:s7('breakwater/safe-still'),Tidal:model('tidal')}
  const held={Cover:s7('phase/cover'),Duelist:s7('duelist/local'),Flow:s7('undertow/flow'),Squall:model('squall')}
  const setting={smoke:[1270000000,8,256],pilot:[1270000000+wave*100000,128,640],
    full:[1270000000+wave*1000000,12288,960]}[size]
  assert.ok(setting&&[1,2].includes(wave))
  if(wave===2){
    assert.equal(previous.wave,1)
    assert.equal(previous.size,size)
    assert.deepEqual(previous.model.intercept,pilot.intercept)
  }
  const [seed,starts,limit]=setting
  return {version:1,size,wave,seed,starts,limit,modes:['standard','physics','arena','open'],
    pilot,train,held,behavior:wave===2?previous.model.orbitals.model:null}
}
if(import.meta.main){
  const [name,size,wave,path]=process.argv.slice(2)
  assert.match(name,/^orbitals-[a-z0-9-]+$/)
  save('runs/s7/'+name+'-in.json',recipe(size,+wave,path?read(path):null))
}
