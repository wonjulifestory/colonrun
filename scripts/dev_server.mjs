import http from 'node:http';
import fs from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const worker=await import('data:text/javascript;base64,'+Buffer.from(await fs.readFile(root+'worker.js','utf8')).toString('base64'));
const port=Number(process.env.PORT||8766);
http.createServer(async(req,res)=>{
 try {
  let body='';for await(const chunk of req){body+=chunk;if(body.length>8192){res.writeHead(413);res.end('Too large');return}}
  const request=new Request(`http://127.0.0.1:${port}${req.url}`,{method:req.method,headers:req.headers,...(!['GET','HEAD'].includes(req.method)?{body}: {})});
  const response=await worker.default.fetch(request,{});
  res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));
 }catch {res.writeHead(500);res.end('Local request failed')}
}).listen(port,'127.0.0.1',()=>console.log(`ColonRun local preview: http://127.0.0.1:${port} (AI binding unavailable locally)`));
