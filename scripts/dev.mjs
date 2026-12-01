import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
const root=resolve(new URL('../',import.meta.url).pathname);
const args=process.argv.slice(2);
const setting=(key,fallback)=>args.includes(key) ? args[args.indexOf(key)+1] : fallback;
const host=setting('--host',process.env.HOST||'127.0.0.1');
const port=Number(setting('--port',process.env.PORT||4173));
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.woff2':'font/woff2','.xml':'application/xml','.txt':'text/plain'};
createServer(async(req,res)=>{
  if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{Allow:'GET, HEAD'}).end();return;}
  try {
    const url=new URL(req.url,'http://localhost');
    const pathname=decodeURIComponent(url.pathname);
    let file=resolve(root,'.'+pathname);
    if(!file.startsWith(root+sep)&&file!==root) throw new Error('Invalid path');
    if(pathname.split('/').some(part=>part.startsWith('.'))) throw new Error('Hidden file');
    if((await stat(file)).isDirectory()) {
      if(!url.pathname.endsWith('/')) {res.writeHead(308,{Location:url.pathname+'/'+url.search}).end();return;}
      file=resolve(file,'index.html');
    }
    const body=await readFile(file);
    res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream','Cache-Control':'no-store'}).end(req.method==='HEAD'?undefined:body);
  } catch {res.writeHead(404,{'Content-Type':'text/plain'}).end('Page not found');}
}).listen(port,host,()=>console.log(`Valued Bytes preview: http://${host}:${port}`));
