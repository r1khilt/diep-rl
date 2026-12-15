// Portable profiles use only tracked Striker models and simulator rules.
import {read,save} from '../../season6/common.js'
import {build} from '../builds.js'
const [name='vtrace-bolt',profile='bolt',seed='405000000',size='full',experiment='league']=process.argv.slice(2)
const arm=p=>({...p,striker:{...p.striker,breaker:{}}})
const Bolt=arm(read('models/sieve.json')),Breach=arm(read('models/lake.json'))
const withStats=stats=>({...Bolt,build:build(42,stats)})
const profiles={
  bolt:Bolt,lake:Breach,plate:withStats([0,7,7,7,7,3,2,0]),runner:withStats([4,7,7,7,7,0,1,0]),
  heavy:withStats([0,7,7,7,6,4,2,0])
}
const refine=profile==='cross'||profile==='crossbolt'
const base=profiles[profile]??(profile==='cross'?profiles.plate:profile==='crossbolt'?Bolt:undefined)
if(!/^vtrace[\w.-]*$/.test(name)||!base)throw Error('Invalid policy or run name')
const variant=p=>({...Bolt,striker:{...Bolt.striker,...p}})
const bench={Bolt,Breach,
  Focus:variant({stack:1,orbit:.7,turn:56,margin:23,gap:335,lead:.81}),
  Pressure:variant({lead:.41,extra:1,stack:.88,gap:80,avoid:2,margin:17,orbit:.52,turn:20}),
  Prism:read('models/prism.json')}
const spec={
  seed:Number(seed),base,bench,train:['Bolt','Bolt','Bolt','Breach','Breach','Focus','Pressure','Prism'],
  modes:['standard','arena','standard','open','lag','physics'],
  iterations:750,games:96,limit:720,warm:420,testLimit:1250,validate:100,stride:32,hidden:32,
  self:.15,saveEvery:50,replay:20,reuse:2,batch:224,rate:.0025,maxNorm:.6,entropy:.018,value:.55,
  gamma:.988,lambda:.94,rho:1,pg:1,damage:.86,draw:.025
}
if(refine)Object.assign(spec,{refine:true,entropy:.01,damage:1.15,limit:900,warm:550,draw:.035})
if(size==='smoke')Object.assign(spec,{iterations:3,games:8,limit:240,warm:220,validate:3,testLimit:320,saveEvery:3})
else if(size==='pilot')Object.assign(spec,{iterations:28,games:22,limit:560,warm:380,validate:16,testLimit:780,saveEvery:14,batch:96})
else if(size==='small')Object.assign(spec,{iterations:180,games:72,validate:60,saveEvery:30})
else if(size!=='full')throw Error('Invalid scale')
// Optional matched replay ablation. Hold the opponent stream fixed and
// disable self-play so policy differences cannot also change the other seat.
if(experiment==='fresh'||experiment==='replay'){
  spec.self=0
  spec.paired=true
  if(experiment==='fresh')spec.reuse=0
}else if(experiment!=='league')throw Error('Unknown experiment')
save('runs/s7/'+name+'-in.json',spec)
