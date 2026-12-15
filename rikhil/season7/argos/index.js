import model from './model.json' with {type:'json'}
import {finish} from './policy.js'
function select(node,x){
 while(node.arm===undefined)node=x[node.j]<=node.cut?node.a:node.b
 return node.arm
}
export const choose=x=>select(model.tree,x)
export const rush=x=>select(model.end,x)
export const controls=[()=>0,Object.assign(x=>choose(x),{rush}),choose,Object.assign(()=>0,{rush})]
export const equip=pilot=>({build:pilot.build,pilot,argos:true})
export function createArgos({build,pilot,argos},side,create){
 if(argos!==true||pilot?.argos||build?.tank!==42||pilot?.build?.tank!==42||
    build.stats?.join()!=='0,7,7,7,5,4,3,0'||pilot.build.stats?.join()!==build.stats.join()||
    !Number.isFinite(side)||side<=0)throw Error('Expected speed-five Spread Shot')
 return finish(create(pilot,side),choose,side,rush)
}
