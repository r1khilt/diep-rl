import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {read,save} from '../../season6/common.js'
export const digest=c=>createHash('sha256').update(JSON.stringify(c)).digest('hex')
export function recipe(size='pilot',run=0){
  const read7=s=>read('season7/'+s+'.json')
  const pilot=read7('intercept/local'),orb=read7('orbitals/local')
  const train={Intercept:pilot,Orbitals:orb,Current:read7('current/local'),SafeStill:read7('breakwater/safe-still')}
  const held={NoAction:{...orb,orbitals:{...orb.orbitals,blind:true}},Response:read7('response/local'),
    Cover:read7('phase/cover'),Tidal:read('models/tidal.json')}
  assert.ok(Number.isInteger(run)&&run>=0&&run<64&&(run===0||size==='full'))
  const task={smoke:[1320000000,1323000000,2,4,300],pilot:[1320100000,1323100000,8,16,1100],
    full:[1321000000+10000*run,1324000000+40000*run,128,64,1500]}[size]
  assert.ok(task)
  const [seed,noise,rounds,starts,limit]=task
  return {version:1,seed,noise,rounds,starts,limit,size,run,pilot,train,held,
    modes:['standard','physics','arena','open']}
}
if(import.meta.main){
  const [name,size,run]=process.argv.slice(2)
  assert.match(name,/^venture-[a-z0-9-]+$/)
  save('runs/s7/'+name+'-in.json',recipe(size,run?+run:0))
}
