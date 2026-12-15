import {read} from '../../season6/common.js'
import {withPool} from '../../season4/pool.js'
import {playPanel,actor,fixed} from './arena.js'
const {target}=read('season7/fanselect/aim.json').fanselect
const {model}=read('season7/fanselect/local.json').fanselect
const players={control:fixed.alternate,option:actor({model}),aim:actor({target}),
  half:actor({target,gain:.5}),double:actor({target,gain:2}),both:actor({target,model})}
await withPool(async(play,usage)=>{
  const {summary}=await playPanel(play,players,1210600000,8,1500,['Squall'])
  const best=summary.results.find(r=>r.id!=='control')
  console.log(JSON.stringify({...summary,usage,selected:best.id,player:players[best.id]}))
},3)
