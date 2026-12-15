import {screen,run} from './run.js'
export const arms={Baseline:null,Brake:screen.Brake,Resist:screen.Resist,
 Blend:{mode:'blend',mix:2},Anticipate:{mode:'blend',mix:-2}}
if(import.meta.main)await run('retest',arms,1590200000,8,1500)
