import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {Summit} from '../summit/recipe.js'
import {Helm,panel} from './recipe.js'
export const Harbor=read('season7/harbor/local.json')
const {harbor,...base}=Harbor
const {ripple,...pilot}=Helm
assert.deepEqual(base,Summit)
assert.deepEqual(pilot,Summit)
export const Apex={...Summit,harbor,ripple}
export const extra={Harbor,Apex}
if(import.meta.main){
  save('models/apex.json',Apex)
  save('runs/s7/clash-apex-in.json',panel(extra))
}
