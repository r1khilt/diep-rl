import {read} from '../../season6/common.js'
import {pool,schedule,Helm,Ribbon,Harbor,Formation,Citadel,verify} from './panel.js'
import {summarize} from '../league.js'
import {interval} from '../stats.js'
import {quay} from './index.js'
import {isDeepStrictEqual as equal} from 'node:util'

verify()
const [file='season7/quay/local.json',s='929300000',k='8',list='standard,arena,open,lag,physics',rivals='Helm,Ribbon,Harbor',
  variants='Formation,Citadel,Quay']=process.argv.slice(2)
const seed=+s,n=+k,modes=list.split(','),selected=read(file)
const field={Helm,Ribbon,Harbor,Tidal:{...Ribbon,harbor:Harbor.harbor},Bolt:read('models/bolt.json'),Orbit:read('models/orbit.json'),
  Atlas:read('models/atlas.json'),Duelist:read('season7/duelist/local.json')}
const roster=Object.fromEntries(rivals.split(',').map(key=>[key,field[key]]))
const setup=selected.quay,stats=selected.build.stats
const candidates={Formation,Citadel,Quay:selected,
  Original:read('season7/quay/local.json'),
  Steady:quay(stats,{...setup,timing:{...setup.timing,pulse:0}}),
  Flat:quay(stats,{...setup,pulse:0}),
  CrossOff:quay(stats,{...setup,crossfire:false}),NoTiming:quay(stats,{...setup,timing:null}),
  Build:quay(stats,{aim:0}),Timer:quay(stats,{...setup,fireOnly:true}),
  Birth:quay(stats,{...setup,observe:false}),Walk:quay(stats,{...setup,walk:0}),
  Timing:quay(stats,{...setup,delay:3}),Fallback:quay(stats,{...setup,fallback:true})}
const pilots=Object.fromEntries(variants.split(',').map(id=>[id,candidates[id]]))
const jobs=schedule(roster,modes,seed,n)
const workers=Number(process.env.S4_MAX_WORKERS||2)
await pool(async(play,usage)=>{
  const results={},data={},outcomes={}
  for(const [id,player] of Object.entries(pilots)){
    const {rows}=await play({rows:player},jobs)
    data[id]=rows
    outcomes[id]=rows.map(r=>r.result)
    const summary=results[id]={}
    for(const name of [...Object.keys(roster),...modes,'All','Distinct']){
      const keep=r=>name==='All'||(name==='Distinct'&&!(r.enemy==='Ribbon'&&roster.Helm)&&!(r.enemy==='Tidal'&&roster.Harbor))||r.enemy===name||r.condition===name
      const subset=rows.filter(keep)
      if(!subset.length)continue
      summary[name]={...summarize(subset)}
      if(data.Formation)summary[name].delta=interval(subset,data.Formation.filter(keep))
      if(data.Quay)summary[name].vsSelected=interval(subset,data.Quay.filter(keep))
    }
    if(roster.Helm&&roster.Ribbon||roster.Harbor&&roster.Tidal){
      const trace=enemy=>rows.filter(r=>r.enemy===enemy).map(({result,ticks,hp})=>({result,ticks,hp}))
      if(roster.Helm&&roster.Ribbon)summary.identical=equal(trace('Helm'),trace('Ribbon'))
      if(roster.Harbor&&roster.Tidal)summary.tidalIdentical=equal(trace('Harbor'),trace('Tidal'))
    }
    console.error(id,summary.All.w,summary.All.l,summary.All.d,summary.identical,usage.jobs,usage.ticks)
  }
  console.log(JSON.stringify({seed,n,modes,roster:Object.keys(roster),pilots,results,outcomes,usage}))
},{workers})
