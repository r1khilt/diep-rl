// Generate a portable config with opponents embedded for offline workers.
import {read,save} from '../../season6/common.js'
const [name='oracle-a',profile='S11',key='400000000',size='full',method='paired',roster='internal']=process.argv.slice(2)
function publicRoster(){
  const readModel=name=>read('models/'+name+'.json')
  const actors=Object.fromEntries(['snow','talon','pioneer','sieve','orbit','prism','tempo'].map(k=>[k,readModel(k)]))
  // Include stock classes to sample rushes, minions, heavy fire and long range.
  Object.assign(actors,{Spike:'Spike',Factory:'Factory',Hybrid:'Hybrid',Ranger:'Ranger',Ram:'Ram'})
  return {actors,base:actors[profile.toLowerCase()]}
}
function internalRoster(){
  const actors=read('runs/s7/allstars.json')
  const roster=read('runs/s7/duofit-in.json').roster
  const {players}=read('runs/s7/mix-in.json')
  const base=actors[profile]??roster[profile]??players[profile]
  Object.assign(actors,{S11:roster.S11,S00o:roster.S00o,Ember:players.ember,Prism2:actors.Prism,Bow2:actors.Bow})
  actors.Striker={build:{tank:42,stats:[0,7,7,7,7,2,3,0]},striker:{gap:530,orbit:.9,margin:27,avoid:5,lead:.7,extra:-1,center:-.3}}
  return {actors,base}
}
if(!['public','internal'].includes(roster))throw Error('Unknown roster')
const {actors,base}=roster==='public'?publicRoster():internalRoster()
if(!/^oracle[\w.-]*$/.test(name)||base?.build?.tank!==12)throw Error('Expected an Oracle name and Overlord base')
const spec={
  seed:Number(key),base,actors,modes:['standard','arena','open','standard','lag','physics'],
  stride:profile.toLowerCase()==='talon'?32:44,delay:3,hidden:24,members:3,epochs:7,rate:.003,
  reward:{health:.10,early:.17,horizon:88},self:.12,
  rounds:4,starts:5600,batch:128,spacing:4,trials:4,limit:690,capacity:40000,
  validate:400,testLimit:1100,margins:[.025,.09]
}
if(size==='smoke')Object.assign(spec,{rounds:2,starts:16,batch:16,validate:4,limit:250,testLimit:300})
else if(size==='pilot')Object.assign(spec,{rounds:1,starts:320,batch:80,validate:80,limit:440,testLimit:720})
else if(size==='small')Object.assign(spec,{rounds:2,starts:900,validate:120})
else if(size==='large')Object.assign(spec,{rounds:5,starts:9000,trials:5,validate:800,capacity:80000})
else if(size!=='full')throw Error('Unknown scale')
if(method==='q')spec.q={gamma:.986,damage:.25,timeUnit:40,mc:.32,threshold:.035,temperature:.17,sweeps:3,epochs:3,cutoffs:[.03,.35]}
else if(method!=='paired')throw Error('Unknown learner')
save('runs/s7/'+name+'-in.json',spec)
