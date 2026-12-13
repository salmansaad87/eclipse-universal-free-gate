import {createServer} from 'node:http';
import {Readable} from 'node:stream';
import {handle} from './gate.mjs';
createServer(async (req,res)=>{
  try{
    const hasBody=!['GET','HEAD'].includes(req.method);
    const url=new URL('http://localhost');url.pathname=req.url.split('?')[0];
    const result=await handle(new Request(url,{method:req.method,headers:req.headers,...(hasBody?{body:Readable.toWeb(req),duplex:'half'}:{})}));
    res.writeHead(result.status,Object.fromEntries(result.headers));
    res.end(Buffer.from(await result.arrayBuffer()));
  }catch{if(!res.headersSent)res.writeHead(400,{'Content-Type':'application/json'});res.end('{"error":"Invalid request"}');}
}).listen(Number(process.env.PORT??8787),process.env.HOST??'127.0.0.1');
