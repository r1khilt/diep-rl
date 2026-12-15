import {save} from '../../season6/common.js'
import {search} from './train.js'

export async function cloud(args,write=save,seconds=3800){
  const [name,...sizes]=args
  if(!/^quay[\w-]*$/.test(name)||sizes.length!==5)throw Error('Expected quayNAME seed generations population screen depth')
  const path='runs/s7/'+name,deadline=performance.now()+Math.max(0,seconds-5)*1000
  const timer=setTimeout(()=>{
    console.error('Quay reached hard deadline. Retaining last complete checkpoint.')
    process.exit(0)
  },seconds*1000)
  try{
    return await search(sizes,{deadline,log:console.log,checkpoint:q=>{
      write(path+'.json',q)
      write(path+'-best.json',q.best)
    }})
  }finally{clearTimeout(timer)}
}
if(import.meta.main)await cloud(process.argv.slice(2))
