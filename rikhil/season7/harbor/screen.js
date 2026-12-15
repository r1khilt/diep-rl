import {pool,training,schedule,Summit} from './arena.js'
import {summarize} from '../league.js'
const options={Side:{focus:.45},Sweep:{focus:1.2},Thin:{focus:.75,min:1,range:155},Slip:{focus:0,dodge:.6},Sidestep:{focus:0,dodge:4},Both:{focus:.6,dodge:1}}
const thin={focus:.75,min:1,range:155}
const next={Thin:thin,Accurate:{...thin,lead:1,body:.92,offset:.1,drag:1},
  Crowd:{...thin,focus:1.25,lead:1,body:.88,offset:0,drag:1},
  Juke:{focus:0,feint:.68,period:13,min:1},Wave:{...thin,feint:.8,period:18},
  Fast:{...thin,feint:.4,period:13,min:1,range:350},Early:{...thin,focus:.4,body:.9,drag:1,save:0},
  Press:{...thin,focus:.55,feint:.22,range:305,period:19,lead:.95,drag:1}}
const selection={Thin:next.Thin,Accurate:next.Accurate,Fast:next.Fast,Early:next.Early}
const modes=['open','arena','standard','lag']
await pool(async(play,usage)=>{
  const stage=Number(process.argv[2]||1)
  const roster={Formation:training.Formation}
  if(stage===3)roster.Citadel=training.Citadel
  const names=stage===2?modes.slice(0,3):modes
  const jobs=schedule(roster,names,920000000+stage*1000000,[0,5,8,7][stage])
  for(const [name,p] of Object.entries({Summit:null,...(stage===1?options:stage===2?next:selection)})){
    const [r]=Object.values(await play({[name]:p?{...Summit,harbor:p}:Summit},jobs))
    const {w,l,d}=summarize(r)
    console.log(name,w,l,d,names.map(m=>r.filter(a=>a.condition===m&&a.result===1).length),Object.keys(roster).map(k=>r.filter(a=>a.enemy===k&&a.result===1).length),Math.round(r.reduce((s,a)=>s+a.hp[0]-a.hp[1],0)/r.length))
  }
  console.log(usage)
})
