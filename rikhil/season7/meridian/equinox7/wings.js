import {run,train,tasks} from './bench.js'
import {arm} from './feeds.js'
import {evade} from './evade.js'
const [p,make]=arm('Blend')
const controls=['Close','Surge','Sweep','Block','Dodge','Skirt']
export const arms={Aim:[p,make],...Object.fromEntries(controls.map(k=>[k,[p,(a,s)=>evade(make(a,s),s,{gun:k,swarm:k})]]))}
const group=Object.fromEntries(Object.entries(train).filter(([,v])=>[12,20,32,39].includes(v.build.tank)))
if(import.meta.main)run('wings',tasks(2008828000,4,group,['center','open','arena','clean','jitter','half']),arms,group)
