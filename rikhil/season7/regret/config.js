import {read,save} from '../../season6/common.js'
const [name='regret7',key='861000000',scale='full',arm='all']=process.argv.slice(2)
if(!/^regret[\w.-]*$/.test(name)||!['all','aim','move'].includes(arm))throw Error('Invalid run name or arm')
const Cross=read('season7/vtrace/cross.json'),Sparrow=read('season7/recipes/elite.json').bench.Sparrow
const Rook={...Cross,crush:read('season7/crush/local.json').crush}
const spec={
 seed:Number(key),pilot:Cross,rivals:{Cross,Sparrow,Rook},modes:['standard','open','arena'],
 regret:{stride:48,warm:16},arms:arm==='all'?[1,2,3,4,5,6,7]:arm==='aim'?[1,2,3,4]:[5,6,7],
 starts:15000,maxIndex:10,grace:160,horizon:205,alternatives:3,batch:100,
 finish:.7,damage:.65,lambda:25,penalty:.6,threshold:.006
}
if(scale==='smoke')Object.assign(spec,{starts:10,maxIndex:2,horizon:96,grace:65,batch:10})
else if(scale==='pilot')Object.assign(spec,{starts:140,maxIndex:5,horizon:160,batch:35,lambda:15,penalty:.35})
else if(scale==='large')Object.assign(spec,{starts:28000,maxIndex:14,horizon:260,alternatives:Math.min(4,spec.arms.length)})
else if(scale!=='full')throw Error('Unknown scale')
save('runs/s7/'+name+'-in.json',spec)
