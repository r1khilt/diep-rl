// Keep the mirror controller intact. Reset the other three profiles and
// seed both direct attacks and flanks, with either ballistic dodge planner.
import {read,save} from '../../season6/common.js'
import {model,defaults,adapt} from './index.js'
const [source='runs/s7/flock-test.json',target='flock-root']=process.argv.slice(2)
if(!/^flock[\w-]*$/.test(target))throw Error('Expected flockNAME')
const checkpoint=read(source)
const m=checkpoint.elite?.[0]??checkpoint
const variants=[{},{weave:true},{weave:true,flank:325},{flank:450},
  {flank:280,lead:10,avoid:9,margin:5,horizon:31,gap:765,orbit:2.3}]
const elite=variants.map(wall=>model({
  base:m.flock.base,rush:{...defaults,...adapt.rush},heavy:{...defaults,...adapt.heavy},
  wall:{...defaults,...adapt.wall,gather:0,...wall}
},m.build.stats))
save('runs/s7/'+target+'.json',{elite})
