'use strict';
// Deterministic, self-contained demo paintings. No external photos or fonts.
function landscape(index) {
  let seed=37+index*79;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const w=1500,h=990,g=Studio.surface(w,h);
  const [sky,paper,sun,far,mid,near,ink]=[
    ['#eac897','#fbf2da','#d65931','#8da499','#407775','#185051','#102f36'],
    ['#b4c7d6','#fff2dc','#fff7d8','#8caac2','#56789c','#354d70','#19263b'],
    ['#e2b784','#f6e8d2','#ca4322','#ca996c','#b1694e','#804334','#402a29']
  ][index];
  function wash(a,b,top,bottom) {
    const grad=g.createLinearGradient(0,top,0,bottom);
    grad.addColorStop(0,a); grad.addColorStop(1,b);return grad;
  }
  g.fillStyle=wash(sky,paper,0,460); g.fillRect(0,0,w,h);
  g.fillStyle=sun; g.beginPath(); g.arc([795,1160,250][index],218,102,0,Math.PI*2);g.fill();
  function ridge(y,amplitude,color,phase,mist,forest) {
    const line=[];
    let rough=0;
    for(let x=0;x<=w;x++) {
      rough=rough*.955+(random()-.5)*5;
      const curve=Math.sin(x/205+phase)*.58+Math.sin(x/69+phase*2)*.22+
        Math.sin(x/27+phase)*.09+Math.sin(x/13)*.025+Math.sin(x/7+phase)*.018;
      line.push(y+curve*amplitude+rough);
    }
    g.fillStyle=mist?wash(color,paper,y-amplitude*.4,y+amplitude*.85):color;
    g.beginPath();g.moveTo(0,h);
    line.forEach((v,x)=>g.lineTo(x,v));
    g.lineTo(w,h);g.closePath();g.fill();
    if(forest) {
      for(let x=0;x<w;x+=2+Math.floor(random()*8)){
        const size=(.15+random()**2)*forest;
        g.save();g.translate(x,line[x]+5);g.scale(size,size);g.fillStyle=color;
        g.fillRect(-.008,-1,.016,1.1);
        for(let j=0;j<15;j++) {
          const k=j/15,span=(.03+k*.15)*(.7+random()*.5);
          g.beginPath();g.moveTo(0,k-1);g.lineTo(-span,k-.8);
          g.lineTo(0,k-.85);g.lineTo(span,k-.79);g.fill();
        }
        g.restore();
      }
    }
  }
  ridge(377,142,far,2+index,true,0);
  ridge(505,185,mid,4+index,true,0);
  ridge(656,172,near,5+index,true,20);
  g.fillStyle=wash(paper,far,670,h);g.fillRect(0,671,w,h-671);
  for(let i=0;i<580;i++){
    g.fillStyle=i%2?'#ffffff69':'#304e481a';g.fillRect(random()*w,673+random()*313,5+random()*80,1+random());
  }
  ridge(968,235,near,4+index,false,58);
  ridge(1060,274,ink,4.8+index,false,117);
  g.strokeStyle=ink;
  for(let i=0;i<7;i++){
    const x=535+random()*160,y=94+random()*118,s=4+random()*10;
    g.beginPath();g.moveTo(x-s,y-s*.4);g.quadraticCurveTo(x-s*.3,y-s*.4,x,y+s*.25);
    g.quadraticCurveTo(x+s*.2,y-s*.35,x+s,y-s*.7);g.lineWidth=s*.16;g.stroke();
  }
  const data=g.getImageData(0,0,w,h);
  for(let i=0;i<data.data.length;i+=4) {
    const noise=(random()+random()-1)*16;
    for(let j=0;j<3;j++) data.data[i+j]+=noise;
  }
  g.putImageData(data,0,0);
  return g.canvas;
}
