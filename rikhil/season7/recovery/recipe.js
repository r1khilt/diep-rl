import {read,save} from '../../season6/common.js'
import {classes} from '../away.js'
const [name='recovery7-base-in',mode='mine',s='790000000',n='80']=process.argv.slice(2)
const seed=+s,per=+n
if(!/^recovery7[\w-]*$/.test(name)||!Number.isInteger(seed)||!Number.isInteger(per)||seed<790000000||
   seed+160000>=810000000||per<1||per>900)throw Error('Invalid recovery panel')
const Kestrel=read('models/kestrel.json')
const roster={Kestrel}
let subset=[55,49,10,25,35,33,32,34]
if(mode==='full')subset=classes
else if(mode==='trail')subset=[55,49,35,33,34]
else if(mode!=='mine'&&mode!=='check'&&mode!=='reset')throw Error('Invalid mode')
if(mode==='trail')roster.TrailOnly={...Kestrel,recovery:read('season7/recovery/traps.json')}
else if(mode!=='mine')roster.Recovery={...Kestrel,recovery:read(mode==='reset'?'season7/recovery/reset.json':'season7/recovery/local.json')}
save('runs/s7/'+name+'.json',{roster,subset,seed,per,delay:2,limit:2250})
