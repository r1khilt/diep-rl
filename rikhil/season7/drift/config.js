import {save} from '../../season6/common.js'
import {variants,rivals,Beacon} from './variants.js'
const [tag='drift-pilot',begin='1231000000',size='pilot',family='mixed']=process.argv.slice(2)
const seed=+begin
const plans={
 smoke:{rounds:1,count:4,starts:1,keep:2,recheck:1,test:1,limit:180,seconds:60},
 pilot:{rounds:3,count:12,starts:2,keep:4,recheck:4,test:3,limit:1500,seconds:240},
 full:{rounds:72,count:40,starts:10,keep:6,recheck:24,test:32,limit:1500,seconds:2850}
}
if(!/^drift-[\w-]+$/.test(tag)||!Object.hasOwn(plans,size)||!['fan','stream','mixed'].includes(family)||
 seed%100000||!Number.isInteger(seed)||seed<1231000000||seed>=1239000000)throw Error('Bad Drift configuration')
const initial=['Sight','Sail','Dusk','Wide','Hook','Clamp','Swift','Waver','Duck','Roll','Snap','Crowd',
 'Coast','Wave','Cut','Ebb','Coastline','Drift','Soft','Max','Shift'].map(k=>variants[k].drift)
const modes=['short','jitter','burst','loss','uneven']
const enemies=family==='fan'?['Tidal']:family==='stream'?['Direct']:['Tidal','Direct']
const panel=modes.flatMap(mode=>['Cover','Stream'].map(enemy=>[mode,enemy]))
const roster=Object.fromEntries(['Tidal','Direct','Cover','Stream'].map(k=>[k,rivals[k]]))
save('runs/s7/'+tag+'-in.json',{seed,family,size,...plans[size],modes,enemies,initial,Beacon,panel,roster})
