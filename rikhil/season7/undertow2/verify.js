import {read,save} from '../../season6/common.js'
import {compile} from './network.js'
export function parity([x,y]){
 const apply=compile(read('season7/undertow2/network.json'))
 let max=0
 for(let i=0;i<x.length;i++){
   const h=x[i].slice(0,24),tokens=[]
   for(let j=24;j<120;j+=12)if(x[i][j+11])tokens.push(x[i].slice(j,j+12))
   const predicted=apply({h,tokens})
   for(let k=0;k<12;k++)max=Math.max(max,Math.abs(predicted[k]-y[i][k>>1][k%2]))
 }
 if(!(max<1e-4))throw Error('Forecast export failed '+max)
 return max
}
if(import.meta.main){
 const data=read('runs/s7/undertow2-parity.json')
 console.log('Maximum difference',parity(data),data[0].length,'frames')
 save('season7/undertow2/witness.json',data.map(v=>v.slice(0,12)))
}
