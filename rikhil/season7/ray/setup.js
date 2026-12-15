import {Strand} from '../strand/study.js'
import {School,lines} from '../cove/setup.js'
import {read,save} from '../../season6/common.js'
import {game} from '../lagoon/game.js'
const [General,Champion,League,Class,Reserve]=Object.values(lines)
const Kitehawk=read('season7/kitehawk/local.json'),Pursuit=read('season7/school/pursuit.json')
export const train={School,Champion,League}
export const transfer={General,Class,Reserve,Kitehawk,Pursuit}
export {Strand,game}
export const load=k=>read('season7/ray/'+k+'.json')
export const write=(k,v)=>save('season7/ray/'+k+'.json',v)
