'use strict';
// ZIP STORE keeps already-compressed image bytes intact. No server or dependency.
const Archive = (() => {
  const crcTable = Uint32Array.from({length:256},(_,i) => {
    for (let k=0;k<8;k++) i=(i>>>1)^((i&1)?0xedb88320:0);
    return i>>>0;
  });
  function crc32(bytes) {
    let c = 0xffffffff;
    for (const byte of bytes) c=(c>>>8)^crcTable[(c^byte)&255];
    return (c^0xffffffff)>>>0;
  }
  function header(...fields) {
    const bytes=[];
    for (const [v,n] of fields) for(let i=0;i<n;i++) bytes.push((v>>>(8*i))&255);
    return new Uint8Array(bytes);
  }
  class Zip {
    parts = [];
    directory = [];
    offset = 0;
    names = new Set();
    async add(name,blob) {
      if (this.offset+blob.size > 384*1024*1024 || this.names.size >= 5000) throw Error('zip');
      const filename=new TextEncoder().encode(name);
      if (filename.length>255 || !name || /[\\/\x00]/.test(name) || this.names.has(name)) throw Error('name');
      const crc=crc32(new Uint8Array(await blob.arrayBuffer()));
      const fields=[[20,2],[0x800,2],[0,2],[0,2],[33,2],[crc,4],[blob.size,4],[blob.size,4],[filename.length,2],[0,2]];
      const local=header([0x04034b50,4],...fields);
      const central=header([0x02014b50,4],[20,2],...fields,[0,2],[0,2],[0,2],[0,4],[this.offset,4]);
      this.parts.push(local,filename,blob);
      this.directory.push(central,filename);
      this.offset+=local.length+filename.length+blob.size;
      this.names.add(name);
    }
    finish() {
      const size=this.directory.reduce((n,p)=>n+p.length,0);
      const end=header([0x06054b50,4],[0,4],[this.names.size,2],[this.names.size,2],[size,4],[this.offset,4],[0,2]);
      return new Blob([...this.parts,...this.directory,end],{type:'application/zip'});
    }
  }
  return {crc32,Zip};
})();
if (typeof module !== 'undefined') module.exports = Archive;
