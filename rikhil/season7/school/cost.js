import {read,save} from '../../season6/common.js'
import {createAgent} from '../../season4/agents.js'
import {streams,measure} from '../polar/cost.js'
import {Kitehawk,train} from './run.js'
import {createSchool} from './index.js'
const School=read('season7/school/local.json')
const frames=streams(Object.keys(train),1916000000,train,Kitehawk)
const factory=(w,side)=>w.school?createSchool(w,side):createAgent(w,side)
const cost=measure(frames,{Kitehawk,School},9,factory)
console.log(cost.frames,cost.results)
save('season7/school/cost.json',cost)
