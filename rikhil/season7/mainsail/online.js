import {run,screen} from './run.js'
export const candidates={Baseline:null,Brake:screen.Brake,Learn:{mode:'stay',gain:.6},
 Reverse:{mode:'stay',gain:-.6},Full:{mode:'stay',gain:1,penalty:3,min:2,cap:40},
 Both:{...screen.Brake,gain:.6}}
if(import.meta.main)await run('online',candidates,1590300000,5,1200)
