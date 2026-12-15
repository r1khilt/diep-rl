import {cirrus} from '../plover/playable.js'

// The compact deployment uses two frozen networks and the camera clock.
// The timing-only control does not load any motion network.
export function exact(vortex){
  return {...cirrus(vortex),monsoon:{blend:0,choice:'exact'}}
}
export function monsoon(vortex,archive){
  const models=archive?.models?.long?.map(m=>m.weights)
  if(models?.length!==2)throw Error('Missing Monsoon forecast')
  return {...cirrus(vortex),monsoon:{mode:'long',models,shift:true,choice:'exact'}}
}
