// Fit the glow in 360 × 360 preview space. Sample contrast across a circle
// and reward edges that continue around the iris, including low-saturation eyes.
function fitIris(pixels){
 const rays=Array.from({length:40},(_,i)=>[Math.cos(i*Math.PI/20),Math.sin(i*Math.PI/20)])
 let best={score:0}
 function search(cx,cy,span,step,min,max,dr,gap){
  for(let x=cx-span;x<=cx+span;x+=step)for(let y=cy-span;y<=cy+span;y+=step){
   const limit=Math.min(max,178-gap-Math.max(Math.abs(x),Math.abs(y)))
   for(let r=min;r<=limit;r+=dr){
    let score=0,hits=0
    for(const [dx,dy] of rays){
     const a=(Math.floor(192+(x+dx*(r-gap))*384/360)+384*Math.floor(192+(y+dy*(r-gap))*384/360))*4
     const b=(Math.floor(192+(x+dx*(r+gap))*384/360)+384*Math.floor(192+(y+dy*(r+gap))*384/360))*4
     const contrast=(Math.abs(pixels[a]-pixels[b])+Math.abs(pixels[a+1]-pixels[b+1])+Math.abs(pixels[a+2]-pixels[b+2]))/3
     if(contrast>10)hits++
     score+=Math.min(contrast,90)
    }
    score*=hits/40*Math.min(1,r/68)
    if(hits>=26&&score>best.score)best={score,x,y,r}
   }
  }
 }
 search(0,0,48,6,40,172,3,5)
 if(!best.score)return null
 const coarse=best
 best={score:0}
 search(coarse.x,coarse.y,6,1,Math.max(38,coarse.r-7),coarse.r+7,1,2)
 return best.score?best:coarse
}
if(typeof module!=='undefined')module.exports=fitIris
