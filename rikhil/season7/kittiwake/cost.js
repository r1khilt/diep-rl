import {measure,streams} from '../polar/cost.js'
import {Rapid5} from '../sundial/speed.js'
import {createAgent} from '../../season4/agents.js'
import {read,save} from '../../season6/common.js'
import {targets} from './screen.js'
import {subset,file} from './game.js'
import {createKittiwake} from './index.js'
const hybrid=process.argv[2]==='hybrid',strict=process.argv[2]==='strict'
const model=read(file(strict?'strict':hybrid?'hybrid':'model'))
const field=subset([...targets,'Ranger','Factory'])
const traces=streams(Object.keys(field),strict?2142350000:hybrid?2142250000:2142150000,field,Rapid5,['burst','sampled','center','jitter'])
const result=measure(traces,{Rapid5:null,Kittiwake:model,Drift:{...model,drift:true}},7,(m,side)=>{
 const base=createAgent(Rapid5,side)
 return m?createKittiwake(m,side,base):base
})
save(file(strict?'strict-cost':hybrid?'hybrid-cost':'cost'),result)
console.log(result.frames,result.results)
