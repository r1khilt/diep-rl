import {withPool} from '../../season4/pool.js'
import {read} from '../../season6/common.js'
import {fixed,playPanel,compare} from './arena.js'
const [file='season7/fanselect/local.json',start='1210200000',size='10',roster='Squall,Cover',baseline='alternate',modes='standard']=process.argv.slice(2)
const candidate=read(file)
if(!candidate.fanselect?.model&&!candidate.fanselect?.target)throw Error('Expected a learned model')
const control=baseline==='matched'?{build:candidate.build,fanselect:{...candidate.fanselect,model:undefined,target:undefined,option:0}}:fixed[baseline]
if(!control)throw Error('Invalid control')
await withPool(async(play,usage)=>{
  const {summary,full}=await playPanel(play,{control,candidate},+start,+size,1500,roster.split(','),modes.split(','))
  const paired=compare(full.candidate,full.control)
  console.error(paired)
  console.log(JSON.stringify({...summary,usage,file,baseline,paired}))
},3)
