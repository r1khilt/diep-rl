import {read} from '../../season6/common.js'
import {build} from '../builds.js'
export const Tidal=read('models/tidal.json'),Cover=read('season7/phase/cover.json')
export const Helm=read('season7/ripple/helm.json'),Duelist=read('season7/duelist/local.json')
export const rivals={Tidal,Helm,Cover,Duelist,Kestrel:read('models/kestrel.json')}
const {ripple,...base}=Helm
const wrap=(undertow,stats=Helm.build.stats)=>({...base,build:build(42,stats),undertow})
export const variants={...rivals}
const boost={gap:230,drive:3.2,margin:18,orbit:1.35,brake:.35,snap:1.9,turn:30}
const back={gap:340,drive:2,margin:25,orbit:1.2,brake:1.8,cut:-1,turn:57}
export const kits={
 Rock:[0,7,7,7,3,5,4,0],Reef:[0,7,7,7,0,7,5,0],Hull:[0,7,7,7,5,4,3,0],
 Glide:[3,7,7,7,5,3,1,0],Slip:[4,7,7,7,4,3,1,0],Punch:[0,7,6,7,7,4,2,0],
 Skin:[0,7,7,6,7,4,2,0],Rush:[3,7,6,7,7,2,1,0],Brittle:[3,7,7,5,7,2,2,0],
 Heal:[0,7,7,7,4,3,2,3],Spark:[1,7,7,7,7,3,1,0],Shell:[0,7,7,7,7,4,1,0]
}
Object.assign(variants,{Wake:wrap({}),Passive:wrap({adaptive:0}),Crash:wrap(boost),Bait:wrap(back)})
for(const [k,stats] of Object.entries(kits))variants[k]=wrap({},stats)
const rest={aim:.5,gap:290,margin:24,turn:52,orbit:1.15,retreat:190,recover:.6}
export const heals={
 Drop:[0,7,7,7,7,3,1,1],Pool:[0,7,7,7,7,2,1,2],Mist:[0,7,7,7,7,2,0,3],Flood:[0,7,7,7,7,1,0,4],
 Sea:[0,7,7,7,7,0,0,5],Vine:[0,7,7,7,6,2,1,3],Rain:[0,7,7,7,5,3,1,3],Dew:[0,7,7,7,6,2,0,4],
 Damp:[1,7,7,7,7,2,0,2],Curl:[2,7,7,7,7,1,0,2],Gush:[1,7,7,7,6,2,0,3],Steam:[0,7,6,7,7,2,0,4]
}
for(const [k,stats] of Object.entries(heals))variants[k]=wrap(rest,stats)
variants.Stone=wrap(rest)
variants.VineStill=wrap({...rest,adaptive:0},heals.Vine)
variants.StoneStill=wrap({...rest,adaptive:0})
const charge={...rest,gap:240,margin:21,trap:1.75,brake:.5,snap:2.5,pursuit:-.4}
const shift={...rest,gap:270,orbit:2,turn:27,lock:9,trigger:.6,pursuit:-1,brake:.7,snap:1.65,cut:-.3}
const drive={...rest,gap:245,margin:19,hold:.08,orbit:.8,turn:41,lock:8,brake:-.7,snap:1.3,guard:1.4}
const pull={...rest,gap:275,margin:28,orbit:.65,turn:70,lock:20,brake:1.6,snap:2.5,trap:2}
const flow={...rest,gap:315,margin:27,orbit:.75,turn:60,lock:10,trigger:1.1,cut:.2,brake:.6,retreat:105}
for(const [id,p] of Object.entries({Charge:charge,Shift:shift,Drive:drive,Pull:pull,Flow:flow})){
 variants[id]=wrap(p)
 variants[id+'Still']=wrap({...p,adaptive:0})
 variants[id+'Plus']=wrap(p,kits.Spark)
}
variants.Flat=wrap({...flow,adaptive:0,retreat:0,guard:0})
