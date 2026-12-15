import {read,save} from '../../season6/common.js'
import {variants} from '../swell/variants.js'

const [name='veto-pilot',begin='942600000',size='pilot',regime='mixed']=process.argv.slice(2)
const seed=+begin
const plans={
  smoke:{starts:6,batch:6,limit:375,seconds:100,trees:8,test:1},
  pilot:{starts:30,batch:10,limit:1500,seconds:250,trees:32,test:2},
  full:{starts:18000,batch:56,limit:1500,seconds:3000,trees:48,test:20}
}
const schedules={mixed:['standard','arrival','arena','arrival','lag','open'],full:['standard','arena','open'],sampled:['arrival'],jitter:['lag']}
if(!/^veto[\w.-]+$/.test(name)||!Object.hasOwn(plans,size)||!Object.hasOwn(schedules,regime)||
  !Number.isInteger(seed)||seed%100000||seed<942500000||seed>=947000000)throw Error('Invalid Veto plan')
const ribbon=read('season7/swell/ribbon.json'),{swell,ripple,...base}=ribbon
const enabled={mixed:['full','stable','jitter'],full:['full'],sampled:['stable'],jitter:['jitter']}[regime]
const roster=ids=>Object.fromEntries(ids.map(id=>[id,variants[id]]))
save('runs/s7/'+name+'-in.json',{seed,size,regime,modes:schedules[regime],...plans[size],
  pilot:{...base,veto:{swell,ripple,interval:56,duration:10,limit:1,enabled}},ribbon,
  train:roster(['Summit','Cover','Duelist','Sparrow','Ribbon','Fast','Pulse','Swell']),
  panel:roster(['Summit','Ribbon','Cover','Fast','Echo','Breach']),
  penalty:1.4,ridge:10,shrink:.035,risk:.35,threshold:.02})
