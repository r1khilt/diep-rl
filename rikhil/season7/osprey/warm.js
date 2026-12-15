import {survey,run} from './run.js'
import {make} from './first.js'
const m=(wind,stats)=>make({wind},stats)
export const warm={Early:survey.Early,Wind:m({}),Fly:m({},'77775000'),Trail:m({shield:.7}),
 Beat:m({drive:5,screen:0,orbit:3,turn:19,margin:6}),Run:m({drive:6,screen:1,range:830,orbit:2.4,turn:50,avoid:3}),
 Strip:m({vertical:640,screen:8,orbit:0,drive:2,wall:1,avoid:3}),Flee:m({drive:1,range:720,screen:6,avoid:4,orbit:1.7,turn:20},'77775000'),
 Eject:m({start:32,shield:.55}),Scout:m({end:44,screen:7,drive:2,avoid:3}),Sweep:m({drive:3,range:770,screen:3,orbit:1.7,turn:20,stay:3}),
 Rush:m({range:820,vertical:680,screen:3,drive:2,orbit:1,avoid:4,wall:3},'77774010')}
if(import.meta.main)await run('warm',warm,1640200000,4,950)
