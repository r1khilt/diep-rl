import {child,survey} from './run.js'
import {compare} from './check.js'
const Gate=structuredClone(child('osprey/select').selected)
Gate.osprey.volley=3
if(import.meta.main)await compare('gate',{Gate,Early:survey.Early},1647000000,10,'gated')
