import {takes} from './takes.js'
export const duration=30000
const smooth=(x,a,b)=>{
 const f=Math.max(0,Math.min(1,(x-a)/(b-a)))
 return f*f*(3-2*f)
}
// Sample the physical scene at an absolute time. No frames to fetch or decode.
export function shotAt(ms){
 const frame=ms*60/1000
 let index=0
 while(index+1<takes.length && frame>=takes[index+1][0])index++
 const [start,title,mode,light,wind,clock,speed,p0,p1,a0,a1,lens,aperture,motion]=takes[index]
 const local=frame-start,span=(takes[index+1]?.[0]??1732)-start
 const f=Math.min(1,local/(span-1))
 const slide=f*(.56+.44*f*(3-2*f))
 const lerp=(a,b)=>a.map((x,i)=>x+slide*(b[i]-x))
 const t=clock+local*speed/60
 const eye=lerp(p0,p1),aim=lerp(a0,a1),offer=motion==='offer'
 if(motion==='lift'){
  const lift=smooth(1.52*smooth(t,.46,2.12),.76,1.46)
  for(const p of [eye,aim]){
   p[2]+=.257*lift
   p[1]+=.433*lift+.067*Math.sin(lift*Math.PI)
  }
 }
 if(title==='Afterglow')aim[1]+=3.48*f*f*f
 return {index,mode,light,wind,t,eye,aim,fov:lens+(offer?10*slide:0),aperture,offer,
  address:smooth(frame,264,284)*(1-smooth(frame,367,388)),
  flash:smooth(frame,1198,1201)*(1-smooth(frame,1201,1216)),
  end:smooth(frame,1656,1716),signature:smooth(frame,1680,1709)}
}
