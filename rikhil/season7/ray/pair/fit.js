import {read,save} from '../../../season6/common.js'
const {rows,arms}=read('season7/ray/pair/screen.json')
if(rows.length!==300)throw Error('Incomplete pair study')
const values=arms.map((_,i)=>rows.reduce((s,r)=>s+r.out[i][0],0))
const best=values.indexOf(Math.max(...values.slice(1)),1)
console.log(values,best)
save('season7/ray/pair/local.json',arms[best])
