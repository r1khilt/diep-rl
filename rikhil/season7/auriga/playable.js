// Inference construction has no research code or roster dependencies.
// Supply a Vortex checkpoint, a compact Swash selector, and (optionally)
// the two Monsoon displacement networks.
import {install} from '../swash/playable.js'
import {exact,monsoon} from '../monsoon/playable.js'
import {compose} from './index.js'

export function prepare(vortex,selector,archive){
  const pilot=selector?install(vortex,selector):vortex
  if(archive)return monsoon(pilot,archive)
  const q=exact(pilot)
  return {...q,monsoon:{...q.monsoon,shift:true}}
}
export function auriga(vortex,selector,archive){
  return compose(prepare(vortex,selector,archive))
}
