'use strict';
const Studio = (() => {
  function surface(w,h) {
    Wood.assertSize(w,h);
    const c=document.createElement('canvas');
    c.width=w; c.height=h;
    const ctx=c.getContext('2d');
    if (!ctx) throw Error('size');
    ctx.imageSmoothingQuality='high';
    return ctx;
  }
  function prepare(source,o) {
    const {width,height,dx,dy,dw,dh}=Wood.fit(source.width,source.height,o.side,o.mode);
    const g=surface(width,height);
    if (o.mode==='pad' || o.mime==='image/jpeg') {
      g.fillStyle=o.paper;
      g.fillRect(0,0,width,height);
    }
    g.drawImage(source,dx,dy,dw,dh);
    return g.canvas;
  }

  function strip(g,x,y,w,t,wood) {
    const gradient=g.createLinearGradient(0,y,0,y+t);
    const palette=wood==='pine' ? ['#fce0b1','#d2a46e','#eac38c','#96623c']
      : wood==='walnut' ? ['#996b47','#64442f','#815337','#402b20']
      : ['#5f5b56','#2b2928','#3c3835','#1f1d1c'];
    [0,.14,.78,1].forEach((p,i)=>gradient.addColorStop(p,palette[i]));
    g.fillStyle=gradient;
    g.fillRect(x,y,w,t);
    g.save();
    g.beginPath(); g.rect(x,y,w,t); g.clip();
    for(let i=1;i<t;i+=1.6) {
      g.strokeStyle=i%3<1.5?'#ffffff35':'#572c102d';
      g.lineWidth=.7;
      g.beginPath(); g.moveTo(x,y+i);
      g.bezierCurveTo(x+w*.3,y+i+Math.sin(i)*3,x+w*.7,y+i-Math.cos(i)*2,x+w,y+i);
      g.stroke();
    }
    g.restore();
  }

  function slices(base,o) {
    const {width:w,height:h}=base;
    if(o.count) return Wood.panels(w,h,o.count,o.weights);
    return Wood.detect(w,h,base.getContext('2d').getImageData(0,0,w,h).data);
  }
  function mount(base,o,parts) {
    const {width,height,t,rise,boxes}=Wood.layout(base.width,base.height,o,parts||slices(base,o));
    const g=surface(width,height);
    g.fillStyle=o.wall;
    g.fillRect(0,0,width,height);
    for (const {x,w,h,dx,dy} of boxes) {
      g.save();
      if (rise) {
        g.beginPath();
        g.moveTo(dx+w*.1,dy-t);
        g.lineTo(dx+w*.5,dy-t-rise+1);
        g.lineTo(dx+w*.9,dy-t);
        g.strokeStyle='#61584d'; g.lineWidth=Math.max(1,t*.105); g.stroke();
      }
      if (o.frame!=='plain') {
        g.shadowBlur=t*1.2; g.shadowOffsetX=t*.35; g.shadowOffsetY=t*.54;
        g.shadowColor='rgba(52,33,15,.28)';
      }
      g.fillStyle=o.frame==='frame' ? ({pine:'#b98c5c',walnut:'#62412b',black:'#272625'})[o.wood] : o.wall;
      const inset=o.frame==='frame'?t:0;
      g.fillRect(dx-inset,dy-t,w+2*inset,h+2*t);
      g.restore();
      if(t) {
        strip(g,dx-t,dy-t,w+2*t,t,o.wood);
        strip(g,dx-t,dy+h,w+2*t,t,o.wood);
      }
      g.drawImage(base,x,0,w,h,dx,dy,w,h);
    }
    return g.canvas;
  }

  // Sample a small representation of each candidate, favoring quiet backgrounds.
  function sample(canvas,x,y,w,h) {
    const g=surface(24,12);
    g.fillStyle='white'; g.fillRect(0,0,24,12);
    g.drawImage(canvas,x,y,w,h,0,0,24,12);
    const data=g.getImageData(0,0,24,12).data;
    let sum=0,squares=0;
    for(let i=0;i<data.length;i+=4) {
      const light=.2126*data[i]+.7152*data[i+1]+.0722*data[i+2];
      sum+=light; squares+=light*light;
    }
    const mean=sum/288;
    return {mean,variance:Math.max(0,squares/288-mean*mean)};
  }

  function mark(canvas,o,logo) {
    const w=canvas.width,h=canvas.height,unit=Math.min(w,h);
    const g=canvas.getContext('2d');
    g.save();
    try {
      const text=o.text.trim();
      if(!text && !logo) throw Error('text');
      let size=Math.max(1,unit*o.scale/100);
      g.font='600 '+size+'px "Segoe UI","Microsoft YaHei",sans-serif';
      let mw=logo ? size*2.5*logo.width/logo.height : g.measureText(text).width;
      let mh=logo ? size*2.5 : size*1.25;
      const factor=Math.min(1,w*.84/mw,h*.8/mh);
      mw*=factor; mh*=factor; size*=factor;
      g.font='600 '+size+'px "Segoe UI","Microsoft YaHei",sans-serif';
      g.textAlign='center'; g.textBaseline='middle';
      g.globalAlpha=o.opacity/100;
      const stamp=(cx,cy,light)=>{
        if(logo) g.drawImage(logo,cx-mw/2,cy-mh/2,mw,mh);
        else {
          g.fillStyle=o.ink==='auto'?(light>140?'#171715':'#ffffff'):o.ink;
          g.fillText(text,cx,cy,mw);
        }
      };
      if(o.position==='tile') {
        const radius=Math.hypot(w,h)*.5;
        g.translate(w/2,h/2); g.rotate(o.angle*Math.PI/180);
        const stepX=Math.max(mw+size*3, radius/42), stepY=Math.max(mh+size*2.8,radius/42);
        const light=sample(canvas,0,0,w,h).mean;
        const nx=Math.ceil(radius/stepX)+1,ny=Math.ceil(radius/stepY);
        for(let j=-ny;j<=ny;j++) for(let i=-nx;i<=nx;i++)
          stamp((i+(j%2)*.5)*stepX,j*stepY,light);
      } else {
        const pad=unit*.04;
        const corners={br:[w-pad-mw,h-pad-mh],bl:[pad,h-pad-mh],tr:[w-pad-mw,pad],tl:[pad,pad]};
        const choices=o.position==='auto'?Object.values(corners):
          [o.position==='center'?[(w-mw)/2,(h-mh)/2]:corners[o.position]];
        const best=choices.map(([x,y])=>({x,y,...sample(canvas,x,y,mw,mh)}))
          .sort((a,b)=>a.variance-b.variance)[0];
        stamp(best.x+mw/2,best.y+mh/2,best.mean);
      }
    } finally {g.restore()}
    return canvas;
  }

  function crop(base,box) {
    const g=surface(box.w,box.h);
    g.drawImage(base,box.x,box.y,box.w,box.h,0,0,box.w,box.h);
    return g.canvas;
  }
  function render(base,o,logo,parts) {
    const out=o.mount ? mount(base,o,parts) : crop(base,{x:0,y:0,w:base.width,h:base.height});
    return o.watermark ? mark(out,o,logo) : out;
  }
  return {surface,prepare,slices,mount,mark,crop,render};
})();
