// Keep the legacy API intact. The pinned game client asks for "api/" under
// its own page URL. A short list fits above the name field, or the room
// can be pinned to one opponent by using /play/<id>/.
export const quick=['haven2','guardfast','quasar','strand','vega5','vegawide8','lyra','lyrablend']
export function directory(bots){
  const seen=new Set()
  const index=bots.map(([id,name,,description,{stride=1,inputTicks=0,mirror=false,drop=0,fast=false,slow=false,player}={ }])=>{
    if(!/^[a-z][a-z0-9_-]*$/.test(id)||seen.has(id))throw Error('Invalid or duplicate room id '+id)
    seen.add(id)
    const human=player?.name??(fast||slow||mirror?'Spread Shot':'Penta Shot')
    return {id,name,description,mirror,human,stride,inputTicks,drop,featured:quick.includes(id)}
  })
  if(quick.some(name=>!seen.has(name)))throw Error('Quick play includes an unknown bot')
  return index
}
export function gameRoute(path,entries){
  const hit=/^\/play\/(?:([a-z][a-z0-9_-]*)\/)?(api\/\w*|(?:config|dma|loader|input)\.js)?$/.exec(path)
  if(!hit)return null
  const [,id,resource='']=hit
  if(id&&id!=='api'&&!entries.some(r=>r.id===id))return null
  if(id==='api')return resource?null:{path:'/api/'}
  if(resource==='api/servers'){
    const list=(id?[id]:quick).map(gamemode=>({gamemode,name:entries.find(b=>b.id===gamemode).name}))
    return {list}
  }
  return {path:'/'+resource}
}
export function withMenu(template,n){
  const tag='<a href="/bots/" aria-label="Find an opponent" id="pilot-list">All '+n+' bots &#8599;</a>'
  const style=`<style>
#pilot-list{position:fixed;right:14px;top:12px;z-index:5;padding:8px 14px;border:2px solid #122d45;border-radius:8px;
  font:700 14px/1.25 Ubuntu,Arial,sans-serif;text-decoration:none;color:#122d45;background:#f3faff;box-shadow:0 3px 0 #122d45;opacity:.9}
#pilot-list:is(:hover,:focus-visible){background:#cceffb;opacity:1}
#pilot-list:focus-visible{outline:3px solid #e49b32;outline-offset:4px}
@media(max-width:650px){#pilot-list{right:5px;top:auto;bottom:8px;font-size:12px;padding:5px 9px}}
</style>`
  if(!template.includes('</body>'))throw Error('Missing arena client body')
  return template.replace('</body>',style+tag+'</body>')
}
