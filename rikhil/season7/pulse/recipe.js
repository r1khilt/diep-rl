import {read,save} from '../../season6/common.js'
const load=id=>read('models/'+id+'.json')
const {bench}=read('season7/recipes/elite.json')
export const pilot={...read('season7/vtrace/cross.json'),phase:{jitterOnly:true},crush:read('season7/crush/local.json').crush}
export const rivals=[bench.Sparrow,load('dance'),load('bolt'),pilot,load('breach'),
  read('season7/vtrace/local.json'),pilot,bench.Sparrow]
export function recipe(){
  return {pilot,rivals,scheme:'pulse',modes:['standard','arena','open','physics','standard','lag'],
    batch:64,updates:256,limit:900,stride:32,seed:621000000,init:27182,hidden:32,
    rate:.003,epochs:4,prior:2.4,damage:.9,entropy:.008,drawCharge:.13}
}
if(import.meta.main)save('runs/s7/pulse-in.json',recipe())
