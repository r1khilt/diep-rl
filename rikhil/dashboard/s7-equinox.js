const $=id=>document.getElementById(id)
const response=await fetch('s7-equinox.json')
if(!response.ok)throw Error('Unable to load Equinox study')
const {reports,byClass,times,frames}=await response.json()
const pct=x=>(x*100).toFixed(2)+'%'
const pp=x=>(x>0?'+':x<0?'−':'')+(100*Math.abs(x)).toFixed(2)
const set=(key,value)=>$('eq'+key).textContent=value
function render(){
  const name=$('eqPanel').value
  const q=reports[name],{candidate,control,delta}=q.all
  const secondary=name==='native'||name==='settled'
  set('Design',secondary?'Second simulator. Four original opponents and eight new variants play each camera setting on the same layouts.':
    name==='changes'?'Primary simulator. Three variants per class face each bot under eight combinations of layout, timing and dropped frames.':
    'Primary simulator. Two additional versions switch on one specialist at a time, isolating the contribution of each tactic.')
  set('Lead',pp(delta.mean)+' pp')
  set('Range','Paired 95% interval from '+pp(delta.lo)+' to '+pp(delta.hi)+' points')
  set('Score',pct(candidate.mean))
  set('Base',pct(control.mean))
  set('Meta',delta.starts.toLocaleString('en-US')+' starts, both seats. Equinox recorded '+candidate.w.toLocaleString('en-US')+' wins, '+
    candidate.l+' losses and '+candidate.d+' draws. A draw counts for half a point.')
  const list=$('eqRivals')
  list.replaceChildren()
  for(const [k,{candidate:a,control:b,delta:d}] of Object.entries(q.byClass).sort((a,b)=>b[1].delta.mean-a[1].delta.mean)){
    const item=document.createElement('div'),title=document.createElement('strong'),gain=document.createElement('b')
    const detail=document.createElement('span'),track=document.createElement('i'),prior=document.createElement('em')
    title.textContent=byClass[k]
    gain.textContent=pp(d.mean)+' pp'
    detail.textContent=pct(b.mean)+' → '+pct(a.mean)
    track.style.width=pct(a.mean)
    prior.style.left=pct(b.mean)
    item.title='Paired interval '+pp(d.lo)+' to '+pp(d.hi)+' pp'
    item.append(title,detail,gain,track,prior)
    list.append(item)
  }
  set('Take',secondary?'Nearly all the gain came against Auto Trapper. Hunter and Predator had no net change. The two cameras share starts.':
    name==='changes'?'All four classes improved on these variants. Results apply to this targeted group, which was chosen because Solstice struggled against it.':
    'The trap response alone scored '+pct(q.arms.Trap.single.candidate.mean)+'. The paired-shot response alone scored '+pct(q.arms.Halo.single.candidate.mean)+'.')
}
set('Cost','Local CPU time per frame rose from '+times.Solstice.toFixed(1)+' to '+times.Equinox.toFixed(1)+' µs across '+
  frames.toLocaleString('en-US')+' fixed camera frames. The test excludes simulation and network delay.')
$('eqPanel').onchange=render
render()
