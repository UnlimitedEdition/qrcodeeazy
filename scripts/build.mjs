import {build} from 'esbuild';
import {createRequire} from 'node:module';
import {mkdir,cp,readFile,writeFile} from 'node:fs/promises';
import {dirname,resolve} from 'node:path';
const require=createRequire(import.meta.url);
await mkdir('docs',{recursive:true});
const assetNames=['index.html','app.css','favicon.svg'];
for(const n of assetNames) await cp(`src/${n}`,`docs/${n}`);
const out=await build({entryPoints:['src/app.mjs'],bundle:true,minify:true,format:'iife',target:['es2021'],outfile:'docs/app.js',metafile:true,legalComments:'eof'});
const names=new Set(Object.keys(out.metafile.inputs).flatMap(p=>{const m=p.match(/^node_modules\/((?:@[^/]+\/)?[^/]+)/);return m?[m[1]]:[];}));
const notices=[];
for(const name of [...names].sort()){
  const dir=dirname(require.resolve(name+'/package.json'));let found=null;
  for(const n of ['LICENSE','LICENSE.md','LICENSE.txt','license','COPYING']){
    try{found=await readFile(resolve(dir,n),'utf8');break;}catch(e){if(e.code!=='ENOENT')throw e;}
  }
  if(!found) throw new Error('Licenca nije pronađena: '+name);
  notices.push('--- '+name+' ---\n'+found.trim());
}
await writeFile('docs/THIRD-PARTY-NOTICES.txt',notices.join('\n\n')+'\n');
const page=await readFile('docs/index.html','utf8'),js=await readFile('docs/app.js','utf8'),css=await readFile('docs/app.css','utf8'),icon=await readFile('docs/favicon.svg','utf8');
const standalone=page.replace('<link rel="stylesheet" href="./app.css">',()=>'<style>'+css+'</style>').replace('href="./favicon.svg"',()=> 'href="data:image/svg+xml,'+encodeURIComponent(icon)+'"').replace('<script defer src="./app.js"></script>',()=>'<script>'+js.replace(/<\/script/gi,'<\\/script')+'</script>').replace('</html>',()=>'</html>\n<!-- Third-party notices:\n'+notices.join('\n\n').replace(/--/g,'—')+'\n-->\n');
await mkdir('release',{recursive:true});
await writeFile('release/QRCodeEazy.html',standalone);
