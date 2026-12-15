import {targets,run} from './games.js'
import {players} from './pace.js'
import {modes} from './probe.js'
import {variant} from './search.js'
const cases={
  Bayes:{},Fast:{lag:4,prior:.15,margin:8},Sticky:{prior:1,stick:.3,margin:35},
  Alarm:{reserve:.03,worst:.9,margin:31,stick:0},Exit:{reserve:.065,escape:.25,lag:6},
  Soft:{spread:6,wall:.8,margin:29,reserve:.18,prior:.32},Certain:{uncertain:0,spread:0,prior:0},
  Terse:{horizon:21,spread:2,turn:.15},Large:{horizon:43,spread:5,lag:7,margin:44,reserve:.04},
  Wide:{prior:.2,margin:52,spread:7,lag:4,turn:.12,stick:.2,wall:.1,cruise:23},
  Short:{turn:.02,horizon:23,margin:31,reserve:.04,wall:0,prior:.2},
}
export const lineup={Windrose:null,React:players.React,Lateral:players.Lateral,
 Danger:{lock:true,trust:2,danger:16,gap:0,orbit:0,margin:45,correction:0}}
for(const [id,robust] of Object.entries(cases))lineup[id]={lock:true,stale:16,robust}
if(import.meta.main)run('sensitivity',lineup,{Rocketeer:targets.Rocketeer,New:variant(1770555000)},1770500000,modes,6)
