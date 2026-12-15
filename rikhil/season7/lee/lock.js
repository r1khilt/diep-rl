import {read} from '../../season6/common.js'
import {Tidal} from './panel.js'
const basic=read('season7/lee/screen.json').results
const noisy=read('season7/lee/combined.json').results
const swarm={...basic.Soon.p,variable:noisy.Deep.p}
const heavy={...basic.Lee.p,variable:noisy.Deep.p}
export const Lee={...Tidal,lee:{swarm,heavy}}
if(import.meta.main)console.log(JSON.stringify(Lee))
