'use strict';
// Run with Node.js from the repository root. The offline build has no dependencies.
const fs=require('node:fs');
const path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,file),'utf8');
const html=read('index.html')
  .replace(/<link rel="stylesheet" href="(src\/[\w.-]+)">/g,(_,f)=>'<style>\n'+read(f)+'</style>')
  .replace(/<script src="(src\/[\w.-]+)"><\/script>/g,(_,f)=>'<script>\n'+read(f)+'\n</script>');
if(html.includes('src="src/')||html.includes('href="src/')) throw Error('Missing asset');
const dir=path.join(__dirname,'dist');
fs.mkdirSync(dir,{recursive:true});
fs.writeFileSync(path.join(dir,'WoodArt.html'),html.replace('<head>','<head>\n<!--\n'+read('LICENSE')+'\n-->'));
