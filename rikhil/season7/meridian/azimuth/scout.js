import {tasks,Guard,run,peers} from './bench.js'
import {azimuth} from './index.js'
export const options={Model:{},Half:{gain:.5},Linear:{gain:0},Shove:{push:1.6,range:185},Wiggle:{spin:32,spread:23},Fan:{spin:1000,spread:10,push:.9}}
export const arms=Object.fromEntries(Object.entries(options).map(([k,p])=>[k,[Guard,(a,s)=>azimuth(a,s,p)]]))
if(import.meta.main)run('scout',tasks(2007000000,1),arms,peers)
