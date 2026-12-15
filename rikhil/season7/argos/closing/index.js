import model from './model.json' with {type:'json'}
import {closing} from './policy.js'
export const select=x=>x[0]>=model.health&&x[1]>=model.pressure?model.arm:0
export const createCloser=(pilot,side,create)=>closing(create(pilot,side),select)
