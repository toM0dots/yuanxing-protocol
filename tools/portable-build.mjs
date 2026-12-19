// Make a self-contained, file://-friendly edition of the game from dist.
// The optional second argument is a directory of smaller full-size gallery WebPs.
import fs from 'node:fs';
import path,{posix} from 'node:path';
import {fileURLToPath} from 'node:url';
import {packedAssets} from '../dist/exo-asset-manifest.mjs';

const root=fileURLToPath(new URL('../dist/',import.meta.url));
const [output,gallery]=process.argv.slice(2);
if(!output||!output.endsWith('.html'))throw Error('Usage: node tools/portable-build.mjs output.html [gallery-dir]');
const source=file=>fs.readFileSync(path.join(root,file),'utf8');
const assets=new Set(),modules=new Map(),working=new Set();
const mime={webp:'image/webp',svg:'image/svg+xml',jpg:'image/jpeg',png:'image/png',woff2:'font/woff2',mp4:'video/mp4',glb:'model/gltf-binary',gz:'application/gzip'};
function asset(name){
  if(!name.startsWith('assets/')||!fs.existsSync(path.join(root,name)))throw Error('Missing local asset '+name);
  assets.add(name);
  return name;
}
for(const {packed} of Object.values(packedAssets))asset(packed);
for(const f of [
  'exo-surface.webp','exo-mech.webp','ui/field-relief.png','canyon-v2/canyon-hero.jpg',
  'material-drops-v1/material-drops.glb','canyon-v2/rock-rough.jpg','canyon-v2/trail-rough.jpg',
  'ashland-v1/ash-color.jpg','hangar-v1/metal-color.jpg','hangar-v1/panel-color.jpg',
  'biomes-v87/grass-color.jpg','biomes-v87/grass-height.jpg','biomes-v87/forest-color.jpg','biomes-v87/forest-height.jpg',
  'vegetation-v88/bark-color.jpg','vegetation-v88/bark-normal.jpg','vegetation-v88/bark-roughness.jpg'
])asset('assets/'+f);
for(const dir of ['visual-v13','region-archive-v1']){
  for(const f of fs.readdirSync(path.join(root,'assets',dir)))if(/\.(webp|mp4)$/.test(f))asset('assets/'+dir+'/'+f);
}

// A private URL table keeps shared ES modules singletons. The ordinary browser
// fetch API, game state, event handlers and renderer stay isolated from the pack.
function portableRuntime(){
  const data=new Map(),urls=new Map(),mods=new Map();
  const store=(key,type,encoded)=>data.set(key,{type,encoded});
  const bytes=key=>{
    const item=data.get(key);
    if(!item)throw Error('Missing packed file '+key);
    if(Uint8Array.fromBase64)return Uint8Array.fromBase64(item.encoded);
    const str=atob(item.encoded),array=new Uint8Array(str.length);
    for(let i=0;i<array.length;i++)array[i]=str.charCodeAt(i);
    return array;
  };
  const url=key=>{
    if(!urls.has(key))urls.set(key,URL.createObjectURL(new Blob([bytes(key)],{type:data.get(key).type})));
    return urls.get(key);
  };
  async function fetchAsset(input){
    const key='assets/'+new URL(input,document.baseURI).pathname.split('/assets/').pop();
    const content=bytes(key);
    return new Response(content,{headers:{'content-type':data.get(key).type,'content-length':String(content.length)}});
  }
  const moduleURL=name=>{
    if(!mods.has(name))throw Error('Missing packed module '+name);
    return mods.get(name);
  };
  const define=(name,code)=>{
    const linked=code.replace(/@@MODULE:([^@]+)@@/g,(_,file)=>moduleURL(file));
    mods.set(name,URL.createObjectURL(new Blob([linked],{type:'text/javascript'})));
  };
  const css=code=>{
    const style=document.createElement('style');
    style.textContent=code.replace(/@@FILE:([^@]+)@@/g,(_,file)=>url(file));
    document.head.appendChild(style);
  };
  globalThis.EchoPack={url,fetch:fetchAsset,define,moduleURL,css,store};
}
function edit(code,pattern,replacement){
  const result=code.replace(pattern,replacement);
  if(result===code)throw Error('Cannot locate '+pattern);
  return result;
}
function classic(file){
  let code=source(file);
  switch(file){
    case 'expedition.js':return edit(code,"images[k].src='assets/'+v","images[k].src=EchoPack.url('assets/'+v)");
    case 'exo-field-chart.js':return edit(code,"relief.src='assets/ui/field-relief.png'","relief.src=EchoPack.url('assets/ui/field-relief.png')");
    case 'exo-region-art.js':return edit(code,'thumbnail?image.thumb:image.src','EchoPack.url(thumbnail?image.thumb:image.src)');
    case 'exo-survey-ui.js':case 'exo-story-map.js':case 'exo-fire-control.js':
      return edit(code,/(src|href)="(assets\/[^"]+)"/g,(_,tag,p)=>tag+'="${EchoPack.url(\''+asset(p)+'\')}"');
    case 'exo-visuals.js':
      code=edit(code,/\$\{root\}([\w.-]+)/g,(_,p)=>"${EchoPack.url(root+'"+p+"')}");
      return edit(code,"src.startsWith('assets/')?src:root+src","EchoPack.url(src.startsWith('assets/')?src:root+src)");
  }
  return code;
}

function collect(file){
  if(modules.has(file))return;
  if(working.has(file))throw Error('Circular module '+file);
  working.add(file);
  let code=source(file);
  const ref=rel=>{
    const name=posix.join(posix.dirname(file),rel.split('?')[0]);
    collect(name);
    return '@@MODULE:'+name+'@@';
  };
  if(file==='exo-terrain-stream.mjs'){
    code=edit(code,/new Worker\(new URL\('([^']+)',import\.meta\.url\)\)/,(_,p)=>"new Worker('"+ref(p)+"')");
  }
  if(file==='exo-terrain-worker.js'){
    code=edit(code,/importScripts\(([^)]+)\);/,(_,inputs)=>inputs.split(',').map(s=>source(s.trim().slice(1,-1).split('?')[0])).join('\n;\n'));
    code=edit(code,/import\('([^']+)'\)/,(_,p)=>"import('"+ref(p)+"')");
  }
  if(file==='exo-asset-loader.mjs')code=edit(code,'fetcher=globalThis.fetch','fetcher=globalThis.EchoPack.fetch');
  code=code.replace(/(\bfrom\s*|\bimport\s*)(['"])(\.{1,2}\/[^'"]+?\.(?:mjs|js))(?:\?[^'"]*)?\2/g,(_,prefix,quote,p)=>prefix+JSON.stringify(ref(p)))
           .replaceAll('import.meta.url','document.baseURI');
  modules.set(file,code);
  working.delete(file);
}
const html=source('index.html');
const entry=html.match(/<script type="module" src="([^"?]+)/)[1];
collect(entry);
const styleSheets=[...html.matchAll(/<link rel="stylesheet" href="([^"?]+)/g)].map(match=>
  source(match[1]).replace(/url\((['"]?)(assets\/[^'")]+)\1\)/g,(_,quote,p)=>'url("@@FILE:'+asset(p)+'@@")'));
const scripts=[...html.matchAll(/<script src="([^"?]+)/g)].map(m=>[m[1],classic(m[1])]);
const frame=html.replace(/<link rel="(?:stylesheet|preload)"[^>]*>/g,'').replace(/<script[^>]* src="[^"]+"[^>]*><\/script>/g,'');
if(/<script\b/.test(frame))throw Error('Unrecognized script tag');
const fd=fs.openSync(output,'w');
const write=str=>fs.writeFileSync(fd,str);
const block=(code,attr='')=>write('<script'+attr+'>'+code.replace(/<\/script/gi,'<\\/script').replace(/<!--/g,'<\\!--')+'</script>\n');
try{
  write(frame.slice(0,frame.indexOf('</head>')).trimEnd()+'\n');
  block('('+portableRuntime.toString()+')()');
  for(const name of assets){
    const alt=gallery&&name.includes('/region-archive-v1/')&&!name.endsWith('-thumb.webp')?path.join(gallery,path.basename(name)):null;
    const encoded=fs.readFileSync(alt||path.join(root,name)).toString('base64');
    const type=mime[name.split('.').pop()];
    if(!type)throw Error('Unknown format '+name);
    block('EchoPack.store('+JSON.stringify(name)+',"'+type+'","'+encoded+'")');
  }
  for(const css of styleSheets)block('EchoPack.css('+JSON.stringify(css)+')');
  write(frame.slice(frame.indexOf('</head>'),frame.indexOf('</body>')).trimEnd()+'\n');
  for(const [name,code] of modules)block('EchoPack.define('+JSON.stringify(name)+','+JSON.stringify(code)+')');
  for(const [name,code] of scripts)block(code,' data-game="'+name+'"');
  block('import(EchoPack.moduleURL("'+entry+'")).catch(error=>{console.error(error);ExoMapStatus.fail("asset")})',' type="module"');
  for(const font of ['OFL-ChakraPetch.txt','OFL-WDXL.txt']){
    write('<script type="text/plain" data-notice="'+font+'">'+source('assets/fonts/exo-console/'+font)+'</script>\n');
  }
  write('</body></html>\n');
}finally{fs.closeSync(fd);}
console.log(`${assets.size} files, ${modules.size} modules, ${scripts.length} scripts, ${(fs.statSync(output).size/1048576).toFixed(1)} MiB`);
