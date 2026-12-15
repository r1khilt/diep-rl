import {read,save} from '../../season6/common.js'
import {game} from '../lagoon/game.js'
import {playable as zenith} from '../zenith/playable.js'
import {playable as helios} from '../helios/playable.js'
import {trainingLines} from '../sundial/pressure.js'
export const Zenith=zenith('Zenith',read),HeliosPress=helios('HeliosPress',read)
export const Corona=read('season7/corona/model.json'),School=read('season7/school/local.json')
const [General,Champion,League,Class,Reserve]=Object.values(trainingLines()).filter(a=>a.build.tank===52)
const Kitehawk=read('season7/kitehawk/local.json'),Pursuit=read('season7/school/pursuit.json')
export const familiar={Corona,School}
export const variants={General,Champion,League,Class,Reserve,Kitehawk,Pursuit}
export const load=k=>read('season7/eddyline/'+k+'.json')
export const write=(k,v)=>save('season7/eddyline/'+k+'.json',v)
export const modes=['center','arena','open','clean','physics','half','near','jitter','burst','loss']
export {game}
