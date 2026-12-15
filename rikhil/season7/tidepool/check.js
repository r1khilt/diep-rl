import {run} from './run.js'
import {target,rivals} from '../weir/fit.js'
import {read,save} from '../../season6/common.js'
const {models}=read('season7/tidepool/fit.json')
const model=models.actions
save('season7/tidepool/model.json',model)
const arms={Variable:{},Reef:{force:true},Tidepool:{model}}
run('check-burst',2052000000,24,{...target,...rivals(2052100000,7)},['burst'],arms)
run('check-other',2053000000,8,rivals(2053100000,5),['jitter','uneven','loss','longBurst','heavy','reduced'],arms)
run('check-shift',2054000000,8,rivals(2054100000,5),['fastIn','slowIn','soft','hard','split','offsetLoss'],arms)
