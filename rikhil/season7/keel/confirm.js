import {bastion,screen} from './pool.js'
import {load,settings as qualification} from './select.js'
export const panels=Object.fromEntries(['full','broken'].map((key,i)=>[key,{...qualification[key],
  seed:1361000000+i*1000000,n:40,limit:1500}]))
if(import.meta.main){
  const keel=load('params')
  if(process.argv[2]==='model')console.log(JSON.stringify({...bastion,keel}))
  else{
    const results={}
    for(const [key,settings] of Object.entries(panels))
      results[key]=await screen(settings,{Bastion:null,Keel:keel})
    console.log(JSON.stringify(results))
  }
}
