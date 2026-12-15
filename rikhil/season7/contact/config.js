import assert from 'node:assert/strict'
import {save,read} from '../../season6/common.js'
import {recipe as forecast} from '../intercept/config.js'
export function recipe(size='pilot'){
  const {train,held,modes}=forecast('pilot')
  const scale={smoke:[1220000000,8,320],pilot:[1220100000,160,960],full:[1221000000,24576,1500]}[size]
  assert.ok(scale)
  const [seed,starts,limit]=scale
  return {version:1,size,seed,starts,limit,start:96,train,held,modes,pilot:read('season7/intercept/local.json')}
}
if(import.meta.main){
  const c=recipe(process.argv[2])
  save('runs/s7/contact-'+c.size+'-in.json',c)
}
