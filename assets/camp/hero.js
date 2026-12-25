import {duration,shotAt} from './timeline.js'

const stage=document.querySelector('[data-camp]')
const canvas=stage.querySelector('canvas')
const button=stage.querySelector('button')
const address=stage.querySelector('.camp-address')
const end=stage.querySelector('.camp-signature')
const flash=stage.querySelector('.camp-flash')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const coarse=matchMedia('(pointer: coarse)').matches
let playing=!(reduced.matches||navigator.connection?.saveData)
let visible=false,failed=false,loading=false,ready=false,lost=false
let camp,raf=0,last=0,ms=0,resize=true,scale=1,slow=0,fast=0
const frameTime=1000/30
// A scene is built once. Spread the first lap's actor and prop work across
// rendered frames instead of making the first cut pay for the entire cast.
const upcoming=[[2900,'dinner'],[8000,'heal'],[12100,'sunset'],[15800,'pack'],[18300,'fire']]
// Compile the sun, canopy, glass and fabric passes behind the static cover.
// Let the browser handle input between small batches and stop if scrolled away.
let primed=false
function prime(){
 raf=0
 if(!inView()||!playing)return
 try{
  if(!primed){
   camp.resize(320,180)
   camp.draw(shotAt(3400),.016)
   primed=true
  }else{
   const start=performance.now()
   while(performance.now()-start<12){
    if(!camp.prepare('service'))continue
    camp.draw(shotAt(5100),.016)
    resize=true
    raf=requestAnimationFrame(tick)
    return
   }
  }
  raf=requestAnimationFrame(prime)
 }catch(err){fallback();console.warn('Camp preparation unavailable',err)}
}
function label(){
 button.setAttribute('aria-label',playing?'Pause camp animation':'Play camp animation')
 button.dataset.playing=playing?'yes':'no'
 button.hidden=failed||lost||(!ready&&playing)
}
function stop(){
 cancelAnimationFrame(raf);raf=last=0
}
function fallback(){
 failed=true;stop()
 stage.classList.remove('camp-ready')
 label()
}
function inView(){
 return visible&&!document.hidden&&!failed&&!lost
}
function size(){
 const w=stage.clientWidth,h=stage.clientHeight
 if(!w||!h)return
 const budget=coarse?505000:1220000
 const d=Math.min(devicePixelRatio||1,2.2,Math.sqrt(budget/(w*h)),2048/w)*scale
 camp.resize(Math.round(w*d),Math.round(h*d))
 resize=false
}
function draw(dt){
 if(resize)size()
 const shot=shotAt(ms)
 if(shot.end<1)camp.draw(shot,dt)
 address.style.opacity=shot.address
 end.style.opacity=shot.end
 end.firstElementChild.style.opacity=shot.signature
 flash.style.opacity=.19*shot.flash
 stage.dataset.shot=shot.index
}
function tick(now){
 raf=0
 if(!inView()||!camp||(!playing&&!resize))return
 try{
  const delta=last?now-last:0
  if(!last||delta>=frameTime-2||resize){
   if(playing&&ready)ms=(ms+delta)%duration
   if(delta>0&&delta<220){
    slow=Math.max(0,slow+(delta>53?1:-.55))
    fast=Math.max(0,fast+(delta<39?1:-3))
    if(slow>=10&&scale>.58){scale*=.82;resize=true;slow=fast=0}
    else if(fast>=145&&scale<1){scale=Math.min(1,scale/.82);resize=true;slow=fast=0}
   }
   last=now
   draw(Math.min(.08,delta/1000))
   if(upcoming.length && ms>=upcoming[0][0] && camp.prepare(upcoming[0][1]))upcoming.shift()
   if(!ready){
    ready=true;last=0
    stage.classList.add('camp-ready')
    label()
   }
  }
  if(playing)raf=requestAnimationFrame(tick)
 }catch(err){fallback();console.warn('Camp rendering unavailable',err)}
}
async function sync(){
 if(!inView()||!playing){stop();return}
 if(!camp&&!loading){
  loading=true
  try{
   if(!window.WebGL2RenderingContext)return fallback()
   const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'low-power'})
   if(!gl)return fallback()
   const {createCamp}=await import('./engine.js')
   if(!inView()||!playing)return
   camp=createCamp(canvas,gl)
  }catch(err){fallback();console.warn('Camp initialization unavailable',err)}
  finally{loading=false}
 }
 if(camp&&inView()&&playing&&!raf)raf=requestAnimationFrame(ready?tick:prime)
}
button.addEventListener('click',()=>{
 playing=!playing
 label();sync()
})
reduced.addEventListener('change',e=>{
 if(e.matches){playing=false;label();sync()}
})
canvas.addEventListener('webglcontextlost',e=>{
 e.preventDefault();lost=true;stop();stage.classList.remove('camp-ready');label()
})
canvas.addEventListener('webglcontextrestored',()=>{
 lost=ready=false;resize=true;ms=0;label();sync()
})
document.addEventListener('visibilitychange',sync)
window.addEventListener('pagehide',stop)
window.addEventListener('pageshow',sync)
new ResizeObserver(()=>{
 resize=true
 if(camp&&ready&&inView()&&!raf)raf=requestAnimationFrame(tick)
}).observe(stage)
label()
new IntersectionObserver(([entry])=>{
 visible=entry.isIntersecting;sync()
}).observe(stage)
