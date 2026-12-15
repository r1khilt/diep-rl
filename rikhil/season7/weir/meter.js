import {writeFileSync} from 'node:fs'
import {basename} from 'node:path'
const start=performance.now()
process.on('exit',code=>{
 const {user,system}=process.cpuUsage()
 const metrics={code,userSeconds:user/1e6,systemSeconds:system/1e6,wallSeconds:(performance.now()-start)/1000,node:process.version,argv:process.argv.slice(2)}
 const id=basename(process.argv[1],'.js')
 writeFileSync('runs/s7/weir-cpu-'+id+'.json',JSON.stringify(metrics))
})
