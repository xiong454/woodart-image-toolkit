'use strict';
(() => {
  const $=id=>document.getElementById(id);
  let english=false,items=[],current=0,original=false,busy=false,cancelled=false,logo=null;
  let cached=null,timer;
  const tr=(zh,en)=>english?en:zh;
  function status(message,error=false) {
    $('status').textContent=message;
    $('status').classList.toggle('error',error);
  }
  function reason(error) {
    return ({
      detect:tr('未找到明确的通高白色或透明分隔带，请手动选择联数。','No clear full-height gutters. Choose a panel count.'),
      size:tr('图片过大，请控制在 3200 万像素、单边 16384 像素以内。','Limit each canvas to 32 MP and each side to 16384 px.'),
      side:tr('长边须为 0 到 8192 的整数。','Use an integer from 0 to 8192.'),
      cuts:tr('画幅过窄，请减少联数或调整比例。','Panels too narrow. Reduce count or adjust ratios.'),
      ratios:tr('请为每幅填写一个正数比例，或清空等分。','Enter one positive ratio per panel or leave blank.'),
      text:tr('请填写水印文字或选择图标。','Enter text or choose a logo.'),
      zip:tr('压缩包超过 384 MiB，请减少图片或尺寸。','ZIP exceeds 384 MiB. Use smaller batches.'),
      type:tr('仅支持 JPG、PNG、WebP，每张最大 40 MiB。','Use JPG, PNG or WebP up to 40 MiB each.'),
      codec:tr('当前浏览器无法编码此格式，请换用 PNG。','Encoder unavailable. Try PNG.'),
      stop:tr('已取消，未下载部分结果。','Cancelled. No partial download.'),
      limit:tr('队列最多容纳 100 张图片。','Queue limit is 100 images.')
    })[error.message] || tr('无法读取或处理图片，请检查文件。','Unable to read or process this image.');
  }
  function options() {
    const o={};
    for(const e of $('settings').querySelectorAll('input,select')) {
      if(e.type==='file') continue;
      o[e.id]=e.type==='checkbox'?e.checked:['range','number'].includes(e.type)||e.id==='count'?Number(e.value):e.value;
    }
    if(!$('side').validity.valid) o.side=NaN;
    return o;
  }
  function controls() {
    const o=options();
    $('mountFields').hidden=!o.mount;
    $('weights').parentElement.hidden=!o.count;
    $('markFields').hidden=!o.watermark;
    $('woodRow').hidden=o.frame==='plain';
    $('angleRow').hidden=o.position!=='tile';
    $('removeLogo').hidden=!logo;
    $('text').disabled=!!logo;
    $('inkRow').hidden=!!logo;
    $('qualityRow').hidden=o.mime==='image/png';
    $('format').textContent=$('mime').selectedOptions[0].textContent;
    $('mountState').textContent=!o.mount ? tr('关闭','Off') : !o.count ? tr('自动','Auto') : tr(o.count+' 联',o.count+' panels');
    $('markState').textContent=o.watermark?tr('开启','On'):tr('关闭','Off');
    for(const el of document.querySelectorAll('output')) {
      const id=el.getAttribute('for');
      el.value=$(id).value+(id==='angle'?'°':'%');
    }
    $('all').textContent=tr('导出 ZIP','Export ZIP')+' ('+items.length+')';
    $('total').textContent=items.length;
    $('clear').disabled=!items.length;
    $('before').classList.toggle('active',original);
    $('after').classList.toggle('active',!original);
    $('before').setAttribute('aria-pressed',original);
    $('after').setAttribute('aria-pressed',!original);
  }
  function show() {
    clearTimeout(timer);
    controls();
    const item=items[current];
    $('filename').textContent=item?.name||tr('画布','Canvas');
    $('sample').hidden=!item?.demo;
    $('empty').hidden=!!item;
    $('dimensions').textContent='';
    $('one').disabled=$('all').disabled=true;
    $('view').replaceChildren();
    status('');
    if(!item) return;
    const o=options();
    try {
      const base=Studio.prepare(cached,o);
      const parts=o.mount?Studio.slices(base,o):null;
      if(o.mount && !o.count) $('mountState').textContent=tr('识别到 '+parts.length+' 联',parts.length+' detected');
      const result=Studio.render(base,o,logo,parts);
      base.width=0;
      const preview=original?cached:result;
      if(original){
        const g=Studio.surface(cached.width,cached.height);
        g.drawImage(cached,0,0);
        $('view').append(g.canvas);
      } else $('view').append(result);
      $('dimensions').textContent=preview.width+' × '+preview.height+' px';
      $('one').disabled=$('all').disabled=false;
      status(original ? tr('正在查看原图，保存时会应用设置。','Viewing original. Exports include edits.') :
        o.mount&&o.parts ? tr('ZIP 包含未加水印的分幅原画芯。','ZIP includes unmarked panels.') :
        tr('当前设置应用于全部图片。','Settings apply to every image.'));
    } catch(error) {status(reason(error),true)}
  }
  function lock(value,exporting=false) {
    busy=value;
    for(const el of document.querySelectorAll('header,.desk,form,.heading')) el.inert=value;
    $('cancel').hidden=!exporting;
    $('one').hidden=$('all').hidden=exporting;
    $('one').disabled=$('all').disabled=value||!items.length||!$('view').childElementCount;
  }
  function button(text,title,handler,cls) {
    const el=document.createElement('button');
    el.textContent=text; el.title=title; el.setAttribute('aria-label',title);
    el.onclick=handler; el.className=cls||'';
    return el;
  }
  function queue() {
    $('strip').replaceChildren();
    items.forEach((item,i)=>{
      const tile=document.createElement('div'); tile.className='tile';
      const btn=button('',item.name,()=>select(i),i===current?'current':'');
      btn.setAttribute('aria-pressed',i===current);
      btn.append(item.thumb);
      tile.append(btn,button('×',tr('移除 ','Remove ')+item.name,()=>{
        if(busy) return;
        items.splice(i,1);
        if(!items.length) $('demo').disabled=false;
        select(Math.max(0,Math.min(items.length-1,current-(i<current?1:0))));
      },'remove'));
      $('strip').append(tile);
    });
    const plus=button('＋',tr('添加图片','Add images'),()=> $('files').click());
    plus.id='plus';$('strip').append(plus);
    const active=$('strip').querySelector('.current');
    if(active) $('strip').scrollLeft=Math.max(0,active.parentElement.offsetLeft-$('strip').offsetLeft-80);
  }
  async function decode(file) {
    if(!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size>40*1024*1024) throw Error('type');
    const bitmap=await createImageBitmap(file);
    try {Wood.assertSize(bitmap.width,bitmap.height)}
    catch(error){bitmap.close();throw error}
    return bitmap;
  }
  function thumb(source) {
    const g=Studio.surface(180,126);
    const s=Math.max(180/source.width,126/source.height);
    const w=source.width*s,h=source.height*s;
    g.drawImage(source,(180-w)/2,(126-h)/2,w,h);
    return g.canvas;
  }
  async function select(i) {
    if(busy) return;
    lock(true);
    try {
      cached?.close?.(); cached=null;
      current=i;
      const item=items[i];
      if(item) cached=item.demo?item.source:await decode(item.file);
      queue(); show();
    } catch(error) {
      queue();$('view').replaceChildren();status(reason(error),true);
    } finally {lock(false)}
  }
  function demos() {
    if(busy || items.some(x=>!x.demo)) return;
    items=['云岫','月湖','秋林'].map((name,i)=>{
      const source=landscape(i);
      return {name:name+'.png',demo:true,source,thumb:thumb(source)};
    });
    select(0);
  }
  async function add(files) {
    if(busy||!files.length) return;
    lock(true);
    const added=[],errors=[];
    const real=items.filter(x=>!x.demo);
    for(const file of files) {
      if(real.length+added.length>=100){errors.push(reason(Error('limit')));break}
      try {
        const bitmap=await decode(file);
        added.push({name:file.name,file,thumb:thumb(bitmap)});
        bitmap.close();
      } catch(error) {errors.push(file.name+' · '+reason(error))}
    }
    lock(false);
    if(added.length) {
      items=real.concat(added);
      $('demo').disabled=true;
      original=false;await select(real.length);
    }
    if(errors.length) status(tr('部分未导入 · ','Skipped · ')+errors[0]+(errors.length>1?' (×'+errors.length+')':''),true);
  }
  function encode(canvas,mime,quality) {
    return new Promise((resolve,reject)=>canvas.toBlob(blob=>{
      if(!blob || blob.type!==mime) reject(Error('codec'));
      else resolve(blob);
    },mime,quality/100));
  }
  function download(blob,name) {
    const link=document.createElement('a');
    link.href=URL.createObjectURL(blob);link.download=name;
    document.body.append(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(link.href),60000);
  }
  async function save(batch) {
    if(busy||!items.length)return;
    clearTimeout(timer);
    lock(true,true);cancelled=false;
    const o=options(),zip=new Archive.Zip();
    const targets=batch?items:[items[current]];
    let name='';
    const check=()=>{if(cancelled) throw Error('stop')};
    try {
      for(const [i,item] of targets.entries()) {
        check(); name=item.name;
        status(tr('正在生成 ','Rendering ')+(i+1)+' / '+targets.length);
        const source=item===items[current]?cached:item.demo?item.source:await decode(item.file);
        let base;
        try {base=Studio.prepare(source,o)}
        finally {if(source!==cached)source.close?.()}
        const boxes=o.mount?Studio.slices(base,o):null;
        const out=Studio.render(base,o,logo,boxes);
        const stem=String(i+1).padStart(3,'0')+'-'+Wood.basename(name);
        const file=stem+'-woodart.'+o.mime.split('/')[1].replace('jpeg','jpg');
        const blob=await encode(out,o.mime,o.quality);
        check();
        if(!batch) download(blob,file);
        else {
          await zip.add(file,blob);
          if(o.mount&&o.parts) {
            for(const [j,box] of boxes.entries()) {
              check();
              const part=Studio.crop(base,box);
              await zip.add(stem+'-panel-'+(j+1)+'.png',await encode(part,'image/png',100));
              part.width=0;
            }
          }
        }
        base.width=out.width=0;
      }
      check();
      if(batch) download(zip.finish(),'WoodArt-'+items.length+'.zip');
      status(tr('已生成，请查看浏览器下载。','Ready. Check your downloads.'));
    } catch(error) {
      status((cancelled?'':name+' · ')+reason(error),!cancelled);
    } finally {lock(false)}
  }
  $('settings').oninput=e=>{
    if(e.target.type==='file') return;
    original=false;controls();clearTimeout(timer);
    timer=setTimeout(show,85);
  };
  $('settings').onsubmit=e=>e.preventDefault();
  $('one').onclick=()=>save(false);
  $('all').onclick=()=>save(true);
  $('cancel').onclick=()=>{cancelled=true};
  $('before').onclick=()=>{original=true;show()};
  $('after').onclick=()=>{original=false;show()};
  $('add').onclick=$('empty').onclick=()=>$('files').click();
  $('files').onchange=e=>{add(Array.from(e.target.files));e.target.value=''};
  $('clear').onclick=()=>{items=[];$('demo').disabled=false;select(0)};
  $('demo').onclick=demos;
  $('logoBtn').onclick=()=>$('logo').click();
  $('logo').onchange=async e=>{
    const file=e.target.files[0];e.target.value='';
    if(!file) return;
    lock(true);
    try {
      const bitmap=await decode(file);
      logo?.close();logo=bitmap;
      $('removeLogo').textContent='× '+file.name;original=false;show();
    } catch(error){status(reason(error),true)}
    finally {lock(false)}
  };
  $('removeLogo').onclick=()=>{logo?.close();logo=null;original=false;show()};
  $('reset').onclick=()=>{$('settings').reset();$('removeLogo').click()};
  $('lang').onclick=()=>{
    english=!english;document.documentElement.lang=english?'en':'zh-CN';
    for(const el of document.querySelectorAll('[data-en]')) {
      el.dataset.zh??=el.textContent;
      el.textContent=english?el.dataset.en:el.dataset.zh;
    }
    $('weights').placeholder=tr('等分 · 例 1:2:1',$('weights').dataset.placeholder);
    $('lang').textContent=tr('EN','中文');queue();show();
  };
  document.ondragover=e=>{e.preventDefault();if(!busy)$('stage').classList.add('drag')};
  document.ondragleave=()=>$('stage').classList.remove('drag');
  document.ondrop=e=>{e.preventDefault();$('stage').classList.remove('drag');add(Array.from(e.dataTransfer.files))};
  demos();
})();
