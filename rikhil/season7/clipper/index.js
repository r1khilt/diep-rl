import assert from 'node:assert/strict'
import {isDeepStrictEqual as equal} from 'node:util'
import {createAgent} from '../../season4/agents.js'
import {options} from '../../season6/duel.js'
import {duelWorker} from '../../sim/episode.js'
import {profile,receiver} from '../transfer/stress.js'
import {match,modes,encode} from '../polar/bench.js'
import {build} from '../builds.js'
import {createRudder} from '../rudder/index.js'

let make
const outer='yawl skiff knot auk luff trim ballast school kitehawk osprey tandem sextile'.split(' ')
export function batch(spec,task,share=true){
 const {seed,condition,seat,enemy}=task
 const {players,bench,limit}=spec
 assert.ok(Number.isSafeInteger(seed)&&seed>=2000000000&&seed<2001000000)
 assert.ok((seat===0||seat===1)&&Number.isSafeInteger(limit)&&limit>0)
 const [id,...ids]=Object.keys(players)
 const leader=players[id],other=bench[enemy]
 const order=x=>seat?x.reverse():x
 const {transport,condition:layout}=modes[condition]
 const settings=options(seed,layout)
 if(transport){
   const {inputTicks,viewTicks,jitterTicks}=profile(transport)
   Object.assign(settings,{inputTicks,viewTicks,jitterTicks})
 }
 const results={},fallback=[],splits={}
 const native=k=>{results[k]=match(spec,task,k);fallback.push(k)}
 const eligible=w=>w.build&&!w.booster&&!w.horizon
 if(!eligible(leader)||!eligible(other)){
   for(const k of [id,...ids])native(k)
   return {results,fallback,splits,shared:0,physical:fallback.length}
 }
 const sim=(make??=duelWorker())(settings,{open:'spread',arena:'arena',danny:'spread'}[layout]??'center',
   order([leader.build,other.build].map(b=>build(b.tank,b.stats))))
 const side=sim.profile.side
 const {rudder,...pilot}=leader
 const canShare=share&&rudder&&!outer.some(k=>leader[k])
 const base=canShare&&createAgent(pilot,side)
 let current,calls,action,shared=0
 const replay=f=>{
   assert.equal(f,current)
   if(calls++===0)action=base(f)
   return action
 }
 const peer=(act,i)=>transport?receiver(act,seed,i,transport).sample:f=>act(f)
 const foe=peer(createAgent(other,side),1-seat)
 const active=[]
 for(const k of [id,...ids]){
   const w=players[k]
   if(!eligible(w)||!equal(w.build,leader.build))continue
   const {rudder:p,...rest}=w
   const memo=!!(canShare&&p&&equal(rest,pilot))
   if(memo)shared++
   active.push({k,memo,act:peer(memo?createRudder(p,side,replay):createAgent(w,side),seat)})
 }
 let frames=sim.observe(),state=sim.audit(),ticks=0
 while(ticks<limit&&state.every(s=>s.health>0)){
   current=frames[seat];calls=0
   let command
   for(let j=0;j<active.length;j++){
     const {k,memo,act}=active[j],before=calls
     const a=act(current,ticks)
     if(memo)assert.equal(calls-before,Number(a!==null))
     if(j===0)command=a
     else if(!equal(a,command)){
       splits[k]=ticks
       active.splice(j--,1)
     }
   }
   frames=sim.step(order([command,foe(frames[1-seat],ticks)]))
   state=sim.audit()
   ticks++
 }
 const hp=order(state.map(s=>s.health))
 const score=encode({hp,ticks,result:Number(hp[0]>0)-Number(hp[1]>0),timeout:hp.every(h=>h>0)})
 const survivors=new Set(active.map(a=>a.k))
 for(const k of [id,...ids]){
   if(survivors.has(k))results[k]=score.slice()
   else native(k)
 }
 return {results,fallback,splits,shared,physical:1+fallback.length}
}
