import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
const root=resolve('out'),base=process.env.NEXT_PUBLIC_BASE_PATH??'',port=Number(process.env.PORT??3000);
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2','.txt':'text/plain'};
createServer(async(req,res)=>{try{let path=decodeURIComponent(new URL(req.url,'http://localhost').pathname);if(base){if(path===base){res.writeHead(302,{Location:base+'/'});res.end();return;}if(!path.startsWith(base+'/'))throw Error('outside base');path=path.slice(base.length);}let file=resolve(root,'.'+path);if(file!==root&&!file.startsWith(root+sep))throw Error('outside root');if((await stat(file)).isDirectory())file=resolve(file,'index.html');res.writeHead(200,{'Content-Type':mime[extname(file)]??'application/octet-stream'});res.end(await readFile(file));}catch{res.writeHead(404);res.end('Not found');}}).listen(port,'127.0.0.1',()=>process.stdout.write(`Static preview: http://127.0.0.1:${port}${base}/\n`));
