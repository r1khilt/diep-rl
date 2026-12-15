import {run,train,tasks} from './bench.js'
import {arm} from './feeds.js'
import {evade} from './evade.js'
const [p,make]=arm('Blend')
const configs={Fast:{duration:18},Guard:{},Far:{duration:47,safety:24},Mild:{weight:8},Plus:{commit:2},Wide:{safety:42},Block:'Block'}
export const arms={Lean:[p,make],...Object.fromEntries(Object.entries(configs).map(([k,large])=>[k,[p,(a,s)=>evade(make(a,s),s,{large})]]))}
const group=Object.fromEntries(Object.entries(train).filter(([,v])=>v.build.tank===49))
if(import.meta.main)run('shell',tasks(2008826000,5,group,['center','open','arena','clean','jitter','half']),arms,group)
