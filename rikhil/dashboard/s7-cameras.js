const $=id=>document.getElementById(id)
const response=await fetch('s7-cameras.json')
if(!response.ok)throw Error('Camera comparisons unavailable')
const panels=await response.json()
const pct=x=>(100*x).toFixed(2)+'%'
const points=x=>(x>0?'+':x<0?'−':'')+(Math.abs(x)*100).toFixed(2)
const format=s=>s.replace(/([a-z])([A-Z])/g,'$1 $2')
const notes={
  Polar:'Polar adds specialists for Spread Shot, Streamliner and Factory. Multiple opponents share a class, so raw totals and the class-weighted score can differ.',
  Solstice:'Solstice uses the Glint forecast whenever its tracker can act. It beat Polar against long-range rivals and lost ground against Booster and Triplet.',
  Facets:'Facets waits for a visible firing pattern before switching to Glint. On fresh starts it kept the long-range gains and matched Polar against Booster and Triplet.'
}
function show(){
  const panel=panels[$('cameraPair').value]
  const {classes,byEnemy}=panel[$('cameraMode').value]
  const {reference,candidate,delta}=classes
  $('cameraLead').textContent=points(delta.mean)+' pp'
  $('cameraRange').textContent='Paired 95% interval from '+points(delta.lo)+' to '+points(delta.hi)+' points'
  $('cameraN').textContent=panel.starts+' starts · '+(panel.jobs/2).toLocaleString('en-US')+' games per setting'
  $('cameraNote').textContent=notes[panel.candidate]
  $('cameraScores').replaceChildren()
  for(const [label,row] of [[panel.candidate,candidate],[panel.reference,reference]]){
    const item=document.createElement('div'),name=document.createElement('strong'),stat=document.createElement('b'),wld=document.createElement('span')
    name.textContent=label
    stat.textContent=pct(row.mean)
    wld.textContent=[row.w,row.l,row.d].join(' / ')+'   W / L / D'
    item.append(name,stat,wld)
    $('cameraScores').append(item)
  }
  const grid=$('cameraChart')
  grid.replaceChildren()
  for(const [key,row] of Object.entries(byEnemy).sort(([,a],[,b])=>b.delta.mean-a.delta.mean)){
    const line=document.createElement('div'),title=document.createElement('span')
    const axis=document.createElement('div'),bar=document.createElement('i'),value=document.createElement('b')
    const diff=row.delta.mean
    title.textContent=format(key)
    line.title=title.textContent+' · '+panel.candidate+' '+pct(row.candidate.mean)+' · '+panel.reference+' '+pct(row.reference.mean)
    line.setAttribute('aria-label',line.title+' · change '+points(diff)+' percentage points')
    axis.className='swing'
    bar.style.width=Math.abs(diff)*100+'%'
    bar.className=diff<0?'minus':'plus'
    value.textContent=points(diff)
    if(diff!==0)value.className=diff<0?'bad':'green'
    axis.append(bar)
    line.append(title,axis,value)
    grid.append(line)
  }
}
$('cameraPair').addEventListener('change',show)
$('cameraMode').addEventListener('change',show)
show()
