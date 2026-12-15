import {read,save} from '../../season6/common.js'
import {createAgent} from '../../season4/agents.js'
import {streams,measure} from '../polar/cost.js'
import {pilot,train} from './run.js'
import {marlin} from './index.js'

if(import.meta.main){
  const frames=streams(Object.keys(train),1744000000,train,pilot)
  const pair={Windrose:null,Marlin:read('season7/marlin/local.json')}
  const factory=(p,side)=>marlin(createAgent(pilot,side),side,p)
  const out=measure(frames,pair,9,factory)
  save('season7/marlin/cost.json',out)
  console.log(out.frames,out.results)
}
