// Primary simulator only. A partial generation contributes to usage,
// while the model always comes from the latest complete selection.
import {availableParallelism} from 'node:os'
import {save} from '../../season6/common.js'
import {train} from './train.js'

export async function cloud(args,write=save,seconds=3800){
  const [name,...sizes]=args
  if(!/^harbor[\w-]*$/.test(name)||sizes.length!==5)throw Error('Expected harborNAME seed generations width screen confirm')
  const workers=Math.min(availableParallelism(),Number(process.env.S4_MAX_WORKERS||2),Number(process.env.S4_WORKERS||Infinity))
  const path='runs/s7/'+name
  const deadline=performance.now()+Math.max(0,seconds-5)*1000
  const guard=setTimeout(()=>{
    console.error('Harbor reached hard deadline. Retaining last complete checkpoint.')
    process.exit(0)
  },seconds*1000)
  try{
    return await train(sizes,{workers,deadline,log:console.log,checkpoint:state=>{
      write(path+'.json',state)
      write(path+'-best.json',state.best)
    }})
  }finally{clearTimeout(guard)}
}
if(import.meta.main)await cloud(process.argv.slice(2))
