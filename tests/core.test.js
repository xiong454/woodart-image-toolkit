'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {panels,layout,fit,detect,basename,assertSize}=require('../src/core.js');
const {crc32,Zip}=require('../src/archive.js');

test('half-open cuts cover every input column once',()=>{
  for (const w of [1,2,17,801,1001,2500,16384]) for(let count=1;count<=Math.min(w,9);count++) {
    const parts=panels(w,21,count);
    let x=0;
    for(const p of parts){assert.equal(p.x,x);assert.equal(p.h,21);assert.ok(p.w>=1);x+=p.w}
    assert.equal(x,w);
    assert.equal(parts.length,count);
  }
});
test('ratios accept full-width separators and preserve odd widths',()=>{
  assert.deepEqual(panels(101,55,3,'1：2：1').map(b=>b.w),[25,51,25]);
  assert.deepEqual(panels(100,40,2,'3, 1').map(b=>b.x),[0,75]);
});
test('reject inconsistent ratios, impossible cuts and excessive canvas sizes',()=>{
  for(const s of ['0:1','1:-1','1:4:3','1:NaN','1:10000000','1:0.00001'])
    assert.throws(()=>panels(100,50,2,s));
  for(const n of [-1,0,2.5,4,10]) assert.throws(()=>panels(3,30,n));
  for(const dims of [[0,2],[8192,8192],[16385,1],[-1,3]]) assert.throws(()=>assertSize(...dims));
  assert.throws(()=>fit(500,20,1.5,'fit'));
});
test('size options preserve aspect and center odd crops',()=>{
  assert.deepEqual(fit(600,300,800,'fit'),{width:600,height:300,dx:0,dy:0,dw:600,dh:300});
  assert.deepEqual(fit(600,300,400,'pad'),{width:400,height:400,dx:0,dy:100,dw:400,dh:200});
  assert.deepEqual(fit(200,400,101,'cover'),{width:101,height:101,dx:0,dy:-51,dw:101,dh:202});
});
test('frames never overlap or stretch panels',()=>{
  for(const frame of ['plain','rail','frame']) for(let count=1;count<=9;count++){
    const l=layout(1537,931,{count,weights:'',frame,gap:3,margin:7});
    let right=0;
    for(const b of l.boxes){
      assert.ok(b.dx-l.t>=right);
      assert.ok(b.dy-l.t-l.rise>=0 && b.dy+b.h+l.t<=l.height);
      right=b.dx+b.w+l.t;
    }
    assert.ok(right<=l.width);
    assert.equal(l.boxes.reduce((s,b)=>s+b.w,0),1537);
  }
});
test('white and transparent gutters are removed only when continuous',()=>{
  const data=new Uint8Array(100*4*4).fill(40);
  for(let y=0;y<4;y++) {
    data.fill(255,(y*100+25)*4,(y*100+30)*4);
    data.fill(0,(y*100+70)*4,(y*100+74)*4);
  }
  const boxes=detect(100,4,data);
  assert.deepEqual(boxes.map(b=>[b.x,b.w]),[[0,25],[30,40],[74,26]]);
  assert.equal(layout(100,4,{gap:0,margin:0,frame:'plain'},boxes).width,91);
  data.fill(40,0,400);
  assert.throws(()=>detect(100,4,data),/detect/);
  assert.throws(()=>detect(100,4,data.fill(255)));
});
test('generated stems exclude traversals and bidi overrides',()=>{
  assert.equal(basename('../测试\u202e.png'),'_测试_');
  assert.equal(basename('.jpg'),'image');
});
test('CRC32 standard check value',()=>{
  assert.equal(crc32(Buffer.from('123456789')),0xcbf43926);
});
test('UTF-8 ZIP entries have correct offsets, payload and size',async()=>{
  const zip=new Zip();
  for(const name of ['001-云.png','002-云.png']) await zip.add(name,new Blob(['pixels']));
  await assert.rejects(zip.add('001-云.png',new Blob()),/name/);
  await assert.rejects(zip.add('../escape',new Blob()),/name/);
  await assert.rejects(zip.add('x',{size:385*1024*1024}),/zip/);
  const b=Buffer.from(await zip.finish().arrayBuffer());
  assert.equal(b.readUInt32LE(0),0x04034b50);
  assert.equal(b.readUInt16LE(6),2048);
  assert.equal(b.readUInt16LE(b.length-12),2);
  let dir=b.readUInt32LE(b.length-6);
  for(const name of zip.names) {
    assert.equal(b.readUInt32LE(dir),0x02014b50);
    const start=b.readUInt32LE(dir+42),len=b.readUInt16LE(dir+28);
    assert.equal(b.subarray(start+30,start+30+len).toString(),name);
    assert.equal(b.subarray(start+30+len,start+36+len).toString(),'pixels');
    dir+=46+len;
  }
  assert.equal(dir,b.length-22);
});
