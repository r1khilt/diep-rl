import {read,save} from '../../season6/common.js'
import {audit} from './audit.js'
const {model}=read('season7/weir/tidefit.json')
const {tide,move,aim,lead,delay,stack,wing,center}=model
if(move)throw Error('Expected aim only')
const compact={tide,move,aim,lead,delay,stack,wing,center}
save('season7/weir/tide.json',compact)
audit(compact,1939400000,'probe')
