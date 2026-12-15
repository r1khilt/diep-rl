import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {check} from '../polar/bench.js'
import {table} from '../polar/paired.js'
import {experiment} from '../polar/experiment.js'
import {measure,streams} from '../polar/cost.js'
import {cluster} from '../lumen/audit.js'
import {rivals} from '../gust/recipe.js'
import {field} from '../strand/study.js'
import {league,focus,lineup as zenith} from '../zenith/recipe.js'
import {playable as cinder} from '../cinder/playable.js'
import {playable,names} from './playable.js'

export const lineup=Object.fromEntries(names.map(k=>[k,playable(k,read)]))
const {Juno,JunoLate,JunoSafe,JunoTrack,JunoHidden,JunoFull,JunoLinear,JunoTraps,JunoAim}=lineup
const {Strand,HeliosPress,HeliosFive}=focus
const {Zenith}=zenith
const CinderLearn=cinder('CinderLearn',read)
const standard=['arena','center','clean','physics','open']
const delay=['half','near','sampled','lag3','lag5','lag8','longView']
const gaps=['uneven','short','jitter','burst','loss']
const solo=['arenaFive','arenaEight','soloDrop','soloJitter','arenaLoss']
const sample=['arena','clean','near','lag5','lag8','jitter','burst','arenaEight','arenaLoss']
const traps=['AutoTrapper','TriTrapper','Trapper','Overtrapper']
const stock=Object.fromEntries([...traps,'GunnerTrapper'].map(k=>[k,field[k]]))
const automatic=Object.fromEntries(Object.entries(league).filter(([,p])=>p.build.tank===44))
const rivals24=rivals(traps,2009790000,6)
const guns=rivals(['GunnerTrapper'],2009792000,16)
const altered=rivals([...traps,'GunnerTrapper','Triplet','Twin','Hunter','Streamliner','Rocketeer','AutoGunner','PentaShot'],2009793000,4)
const controls={HeliosPress,JunoTraps,JunoAim,Juno}
const strength={Strand,HeliosPress,HeliosFive,Zenith,CinderLearn,Juno,JunoLate}
const responses={HeliosPress,Zenith,JunoTrack,JunoSafe,JunoLate,Juno}
const forecasts={HeliosPress,CinderLearn,JunoHidden,JunoLinear,JunoFull,Juno}
const panel=(seed,n,bench,conditions,players,limit=1500)=>({seed,n,bench,conditions,players,limit})
export const panels={
  components:panel(2009600000,3,stock,['arena','near','burst','arenaLoss'],controls),
  heavy:panel(2009601000,3,automatic,['arena','clean','near','burst','arenaEight'],responses),
  evolved:panel(2009602000,2,league,['clean','arenaLoss'],{Strand,HeliosPress,Juno}),
  transfer:panel(2009603000,2,rivals24,['arena','near','burst'],responses),
  sight:panel(2009604000,2,guns,['arena','lag5','burst','arenaLoss'],forecasts),
  late:panel(2009605000,8,automatic,['arena','clean','burst','arenaEight','arenaLoss'],{HeliosPress,Juno,JunoLate}),
  classic:panel(2009610000,8,field,standard,strength),
  league:panel(2009615000,8,league,standard,strength),
  altered:panel(2009620000,6,altered,sample,strength),
  open:panel(2009625000,6,field,sample,strength),
  change:panel(2009630000,6,league,sample,strength),
  control:panel(2009635000,8,altered,sample,controls),
  duel:panel(2009640000,12,automatic,[...standard,...delay,...gaps,...solo],responses),
  traps:panel(2009645000,6,rivals24,sample,responses),
  long:panel(2009650000,12,automatic,standard,responses,3000),
  gunner:panel(2009655000,10,guns,[...delay,...gaps,...solo],forecasts),
  steady:panel(2009660000,18,guns,standard,forecasts),
  timing:panel(2009665000,6,league,delay,strength),
  gaps:panel(2009670000,6,league,gaps,strength),
  solo:panel(2009675000,6,league,solo,strength)
}
export function report(k,base='HeliosPress'){
  const c=panels[k],games=check(c,read('season7/juno/'+k+'.json'))
  assert.ok(Object.hasOwn(games,base))
  for(const [id,rows] of Object.entries(games)){
    const {after:a,delta:d}=table(rows,games[base],c.seed,false)
    const {interval:t}=cluster(rows,games[base],c.seed)
    console.log(k,id,a.w,a.d,a.l,...[a.mean,d.mean,d.lo,d.hi,t.lo,t.hi].map(n=>(n*100).toFixed(2)))
  }
}
if(import.meta.main){
  const [op,...keys]=process.argv.slice(2)
  if(op==='report')keys.forEach(k=>report(k))
  else if(op==='cost'){
    const tape=streams(Object.keys(focus),2009780000,focus,HeliosPress,['arena','near','lag5','jitter'])
    save('season7/juno/cost.json',measure(tape,{Strand,HeliosPress,CinderLearn,JunoTraps,JunoAim,Juno,JunoLinear,JunoLate},5))
  }else await experiment('juno',panels)
}
