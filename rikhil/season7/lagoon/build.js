import {read} from '../../season6/common.js'
import {slower} from '../strand/playable.js'
export const Vortex=read('models/vortex.json')
export function slow(speed,extras={}){
  return slower(Vortex,speed,extras)
}
export const builds={Vortex,Zero:slow(0),One:slow(1),Two:slow(2)}
