import {panels} from './confirm.js'
import {load} from './select.js'
import {screen} from './pool.js'
export const settings={...panels.full,n:128,seed:1364000000}
if(import.meta.main)
  console.log(JSON.stringify(await screen(settings,{Bastion:null,Keel:load('params')})))
