import {eddyline} from './index.js'
import local from './local.json' with {type:'json'}

const expected=[0,7,7,7,2,6,4,0]
function compatible(build){
 return build?.tank===42&&Array.isArray(build.stats)&&build.stats.length===8&&
   expected.every((value,i)=>build.stats[i]===value)
}
export function select(x,model=local){
 let tree=model.tree
 while(tree.arm===undefined)tree=x[tree.j]<=tree.cut?tree.left:tree.right
 return model.arms[tree.arm]
}
export function equip(pilot){
 if(!compatible(pilot?.build)||Object.hasOwn(pilot,'eddyline'))
   throw Error('Expected an unwrapped speed-two Spread Shot pilot')
 return {build:pilot.build,pilot,eddyline:true}
}
export function createEddylineAgent(packet,side,create){
 if(packet?.eddyline!==true||!compatible(packet.build)||
    Object.keys(packet).sort().join()!=='build,eddyline,pilot'||
    !Number.isFinite(side)||side<=0||typeof create!=='function')
   throw Error('Invalid Eddyline configuration')
 const {pilot}=equip(packet.pilot)
 return eddyline(create(pilot,side),side,select)
}
export function createEddyline(pilot,side,create){
 return createEddylineAgent(equip(pilot),side,create)
}
