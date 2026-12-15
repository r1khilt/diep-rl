// Offline only. The training client discards the server's outbound bytes and
// observes the already populated camera.view instead. The client input packet
// path is deliberately left intact.
const discard=()=>{}
export function attach(sim,mode){
  if(mode==='stock')return sim
  const {clients}=sim.server()
  for(const {camera} of clients){
    if(typeof camera.updateView!=='function'||typeof camera.compileUpdate!=='function'||
       typeof camera.compileCreation!=='function'||!Array.isArray(camera.view))
      throw Error('Unsupported offline camera')
    if(mode==='silent')camera.compileUpdate=camera.compileCreation=discard
    else if(mode==='indexed')indexView(camera)
    else throw Error('Unknown view mode')
  }
  return sim
}

// Mirror Native/Camera.ts range membership and ordered removals, but use a
// per-camera index instead of repeated linear membership scans. The initial
// spawn and first two camera updates remain stock. No server-global patches.
function indexView(camera){
  const {game,view}=camera
  const manager=game.entities
  const visible=[],inside=[],positions=[],removed=[]
  for(let i=0;i<view.length;i++)positions[view[i].id]=i+1
  const add=obj=>{
    positions[obj.id]=view.length+1
    view.push(obj)
  }
  camera.updateView=function(){
    const c=camera.cameraData.values
    const w=(1920/c.FOV)/1.5,h=(1080/c.FOV)/1.5
    const left=c.cameraX-w,right=c.cameraX+w,top=c.cameraY-h,bottom=c.cameraY+h
    const bits=manager.collisionManager.retrieve(c.cameraX,c.cameraY,w,h).data
    const end=(manager.lastId>>>5)+1
    for(let k=0;k<end;k++){
      let word=bits[k]
      while(word){
        const bit=word&-word
        word^=bit
        const id=(k<<5)+31-Math.clz32(bit),obj=manager.inner[id]
        const p=obj.physicsData.values,q=obj.positionData.values
        const dx=p.sides===2?p.size/2:p.size,dy=p.sides===2?p.width/2:p.size
        if(q.x-dx<right&&q.y+dy>top&&q.x+dx>left&&q.y-dy<bottom&&obj!==c.player&&
           (obj.styleData.values.opacity!==0||obj.deletionAnimation)){
          inside[id]=obj
          visible.push(obj)
        }
      }
    }
    for(const id of manager.globalEntities){
      const obj=manager.inner[id]
      if(inside[id]!==obj){visible.push(obj);inside[id]=obj}
    }
    if(c.player?.hash){visible.push(c.player);inside[c.player.id]=c.player}
    for(let i=0;i<view.length;i++){
      const obj=view[i]
      if(!obj.hash||obj.physicsData&&inside[obj.rootParent.id]!==obj.rootParent)removed.push(obj.id)
    }
    for(let i=0;i<removed.length;i++){
      const id=removed[i],at=positions[id]-1
      const tail=view.pop()
      positions[id]=0
      if(at<view.length){
        view[at]=tail
        positions[tail.id]=at+1
      }
    }
    if(view.length===0){add(game.arena);add(camera)}
    for(const id of manager.otherEntities){
      const obj=manager.inner[id]
      if(!positions[id]&&obj&&!obj.cameraData)add(obj)
    }
    for(let i=0;i<visible.length;i++){
      const obj=visible[i]
      if(!positions[obj.id])add(obj)
      if(!obj.isChild&&obj.children?.length)for(const child of obj.children)if(!positions[child.id])add(child)
      inside[obj.id]=null
    }
    removed.length=visible.length=0
  }
}
