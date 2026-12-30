'use strict';
// Pure geometry. All rectangles are half-open, so adjacent cuts share one boundary.
const Wood = (() => {
  function assertSize(w, h) {
    if (![w,h].every(n => Number.isInteger(n) && n > 0 && n <= 16384) || w*h > 32000000)
      throw Error('size');
  }

  function panels(w, h, count, weights = '') {
    assertSize(w,h);
    if (!Number.isInteger(count) || count < 1 || count > 9 || count > w) throw Error('cuts');
    const ratios = weights.trim() ? weights.trim().split(/[,，:：\s]+/).map(Number) : Array(count).fill(1);
    if (ratios.length !== count || ratios.some(n => !Number.isFinite(n) || n <= 0 || n > 10000))
      throw Error('ratios');
    const total = ratios.reduce((a,b) => a+b,0);
    let left = 0, sum = 0;
    return ratios.map(ratio => {
      sum += ratio;
      const right = Math.round(w*(sum/total));
      if (right <= left) throw Error('cuts');
      const rect = { x:left, y:0, w:right-left, h };
      left = right;
      return rect;
    });
  }

  function fit(w,h,side,mode) {
    assertSize(w,h);
    if (!Number.isInteger(side) || side < 0 || side > 8192) throw Error('side');
    const square = mode !== 'fit';
    const edge = side || Math.max(w,h);
    const scale = square ? edge/(mode === 'cover' ? Math.min(w,h) : Math.max(w,h)) : Math.min(1,edge/Math.max(w,h));
    const dw = Math.max(1,Math.round(w*scale)), dh = Math.max(1,Math.round(h*scale));
    const width = square ? edge : dw, height = square ? edge : dh;
    assertSize(width,height);
    return {width,height,dx:Math.floor((width-dw)/2),dy:Math.floor((height-dh)/2),dw,dh};
  }

  // Detect full-height internal gutters, keeping outer margins intact.
  function detect(w,h,rgba) {
    assertSize(w,h);
    if(rgba.length!==w*h*4) throw Error('detect');
    const runs=[],minimum=Math.max(2,Math.round(w*.002));
    let start=-1;
    for(let x=0;x<w;x++) {
      let blank=true;
      for(let k=x*4;k<rgba.length;k+=w*4) {
        if(rgba[k+3]>4 && Math.min(rgba[k],rgba[k+1],rgba[k+2])<248) {
          blank=false;break;
        }
      }
      if(blank && start<0) start=x;
      if(!blank && start>=0) {
        if(start>0 && x-start>=minimum) runs.push([start,x]);
        start=-1;
      }
    }
    if(!runs.length || runs.length>8) throw Error('detect');
    const boxes=[];
    let left=0;
    for(const [right,next] of [...runs,[w,w]]) {
      if(right-left<Math.max(4,w*.035) || next-right>w*.2) throw Error('detect');
      boxes.push({x:left,y:0,w:right-left,h});
      left=next;
    }
    return boxes;
  }

  function layout(w,h,{count,weights,gap,frame,margin},boxes=panels(w,h,count,weights)) {
    count=boxes.length;
    const content=boxes.reduce((sum,b)=>sum+b.w,0);
    const unit = Math.min(h,content/count*2);
    const t = frame === 'plain' ? 0 : Math.max(1,Math.round(unit*.022));
    const rise = frame === 'rail' ? Math.round(unit*.15) : 0;
    const pad = Math.round(unit*margin/100);
    const space = Math.round(unit*gap/100);
    const width = content+2*pad+2*t*count+space*(count-1);
    const height = h+2*pad+2*t+rise;
    assertSize(width,height);
    let dx=pad+t;
    return {width,height,t,rise,boxes:boxes.map(rect=>{
      const placed={...rect,dx,dy:pad+t+rise};
      dx+=rect.w+space+2*t;
      return placed;
    })};
  }

  function basename(name) {
    const clean = name.replace(/\.[^.]*$/, '').normalize('NFC')
      .replace(/[\x00-\x1f\\/:*?"<>|\u202a-\u202e\u2066-\u2069]/g,'_')
      .replace(/^[. ]+|[. ]+$/g,'');
    return Array.from(clean || 'image').slice(0,50).join('');
  }

  return {assertSize,panels,detect,fit,layout,basename};
})();
if (typeof module !== 'undefined') module.exports = Wood;
