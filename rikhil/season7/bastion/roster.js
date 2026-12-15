import {read} from '../../season6/common.js'
export const aurora=read('models/aurora.json')
export const rival={
  Quay:read('season7/quay/balanced.json'),Shield:read('season7/quay/local.json'),
  Scaled:read('season7/bastion/scaled.json'),Citadel:read('season7/citadel/local.json'),
  Formation:read('season7/formation/local.json'),Pincer:read('season7/pincer/early.json')
}
export function check(seed,count){
  if(!Number.isInteger(seed)||!Number.isInteger(count)||count<1||seed<1300000000||seed+count>1310000000)
    throw Error('Invalid Bastion seed range')
}
export const model=bastion=>({...aurora,bastion})
