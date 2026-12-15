import {read,save} from '../../season6/common.js'
import {classes} from '../away.js'
const [name='transfer7-screen',mode='screen',s='951000000',n='12']=process.argv.slice(2)
const seed=+s,per=+n
if(!/^transfer7[\w-]*$/.test(name)||seed<950000000||seed+160000>=960000000||
   !Number.isInteger(seed)||!Number.isInteger(per)||per<1||per>900)throw Error('Invalid transfer recipe')
const Dance=read('models/dance.json')
const Rook={...read('season7/vtrace/cross.json'),crush:read('season7/crush/local.json').crush}
const variants={
  Default:{},Rush:{gap:0,chase:1.2},Cut:{gap:120,orbit:.5,chase:1,lead:.55},
  Close:{gap:65,orbit:.25,lead:.44,extra:1},Hold:{gap:420,orbit:.55},
  Focus:{gap:165,lead:.52,wing:1},Fan:{gap:45,stack:.54,orbit:.3,lead:.72},
  Body:{gap:45,stack:0,lead:.75}
}
let subset=[48,55],roster={Dance,Rook}
if(mode==='screen'){
  for(const [id,transfer] of Object.entries(variants))roster[id]={...Rook,transfer}
  subset=[48]
}else if(mode==='round'){
  subset=[55]
  for(const [id,transfer] of Object.entries({
    Default:{},Wide:{margin:42},Soon:{horizon:34,pace:20},Quick:{horizon:35,margin:32,delay:4},
    Late:{horizon:15,pace:15},Near:{margin:3,horizon:22},Hold:{maintain:0}
  }))roster[id]={...Rook,transfer}
}else{
  const transfer=read('season7/transfer/local.json')
  roster={Dance,Rook,Foil:{...Dance,transfer},Relay:{...Rook,transfer}}
  if(mode==='confirm'){
    roster={Rook,Relay:{...Rook,transfer},Quest:{...Rook,transfer:{...transfer,after:420}}}
    subset=classes
  }else if(mode==='recover'){
    roster={Scout:{...Dance,transfer:{...transfer,after:420}},Quest:{...Rook,transfer:{...transfer,after:420}}}
    subset=classes
  }else if(mode==='full')subset=classes
  else if(mode!=='target')throw Error('Expected screen, round, target, full, recover or confirm')
}
save('runs/s7/'+name+'.json',{roster,subset,per,seed,limit:2250,delay:2})
