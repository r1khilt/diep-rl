import {read,save} from '../../season6/common.js'
const [name='duelist-pilot',start='871000000',preset='pilot']=process.argv.slice(2)
if(!/^duelist[\w.-]+$/.test(name))throw Error('Invalid name')
const Kestrel=read('models/kestrel.json'),Cross=read('season7/vtrace/cross.json')
const {Sparrow}=read('season7/recipes/elite.json').bench,Cover=read('season7/phase/cover.json')
const rivals={Kestrel,Cross,Sparrow,Cover}
const hold={Pulse:read('models/pulse.json'),Echo:read('models/echo.json'),Breach:read('models/breach.json')}
const c={seed:Number(start),pilot:Kestrel,rivals,hold,modes:['standard','arena','open'],
  codes:[1,2,3,4,5,6],starts:3600,limit:1500,alternatives:3,duelist:{warm:80,minimum:24},
  trees:48,minLeaf:84,shrink:65,depth:6,threshold:.002,draw:.035,risk:.38,batch:24}
if(preset==='smoke')Object.assign(c,{starts:4,limit:350,alternatives:2,minLeaf:2,shrink:3,trees:8,batch:4})
else if(preset==='pilot')Object.assign(c,{starts:24,limit:1200,alternatives:4,minLeaf:9,shrink:10,trees:36,depth:3,risk:.08,batch:12})
else if(preset==='large')Object.assign(c,{starts:9600,alternatives:5,trees:72,minLeaf:110,shrink:75,depth:7})
else if(preset!=='full')throw Error('Unknown preset')
save('runs/s7/'+name+'-in.json',c)
