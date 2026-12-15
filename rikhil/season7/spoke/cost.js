import {writeFileSync} from 'node:fs'
import {createAgent} from '../../season4/agents.js'
import {measure,streams} from '../polar/cost.js'
import {createSpoke} from './index.js'
import {design} from './run.js'

const {players:[Variable,Spoke,Haven2],bench}=design('fresh')
const Selective=design('speed').players[1]
const Radial=design('radial').players[1]
const control=design('others').bench
const Candidate=design('confirm').players[1]
const roster={...bench,Gunner:control[20],Quad:control[4],Mirror:control[42],Penta:control[14]}
const factory=(w,side)=>w.spoke?createSpoke(w.spoke,side,createAgent(w.pilot,side)):createAgent(w,side)
const sample=streams(Object.keys(roster),1965000000,roster,Variable)
const cost=measure(sample,{Variable,Spoke,Haven2,Candidate,Selective,Radial},9,factory)
console.log(cost.frames,cost.results)
writeFileSync(new URL('./cost.json',import.meta.url),JSON.stringify(cost))
