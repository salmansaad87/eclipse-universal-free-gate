export const BRAND="ECLIPSE";
export const FOUNDATION="THE UQAF-NABIRIDI RESEARCH FOUNDATIONS";
export const SERVICE="ECLIPSE UNIVERSAL FREE GATE";
export const ROUTES = Object.freeze({
  research: [ {id:'local-notes',mode:'offline'}, {id:'chatgpt-search',mode:'included',pool:'chatgpt'} ],
  charts:   [ {id:'local-chart',mode:'offline'}, {id:'chatgpt-analysis',mode:'included',pool:'chatgpt'} ],
  code:     [ {id:'local-build',mode:'offline'}, {id:'codex',mode:'included',pool:'codex'} ],
  avatar:   [ {id:'local-3d-animation',mode:'offline'}, {id:'video-provider',mode:'unpriced'} ],
  live_ai:  [ {id:'openai-api',mode:'paid'} ],
  hosting:  [ {id:'local-server',mode:'offline'}, {id:'confirmed-free-host',mode:'included',pool:'hosting'} ],
  domain:   [ {id:'provider-https-subdomain',mode:'included',pool:'https'}, {id:'registered-domain',mode:'unpriced'} ],
  app_store:[ {id:'store-registration',mode:'unpriced'} ],
  lab:      [ {id:'lab-quote',mode:'unpriced'} ]
});
const own = (o,k)=>Object.hasOwn(o,k);
const pools=['chatgpt','codex','hosting','https'];
const zero=()=>Object.fromEntries(pools.map(k=>[k,0]));
export function plan(body){
  if(!body||typeof body!=='object'||Array.isArray(body)) throw Error('Expected JSON object.');
  if(Object.keys(body).some(k=>!['jobs','available'].includes(k))) throw Error('Use jobs and available only.');
  const {jobs,available={}}=body;
  if(!Array.isArray(jobs)||jobs.length<1||jobs.length>16) throw Error('Submit 1–16 jobs.');
  if(!available||typeof available!=='object'||Array.isArray(available)||Object.entries(available).some(([k,v])=>!pools.includes(k)||!Number.isSafeInteger(v)||v<0||v>100000)) throw Error('Invalid available allowances.');
  const limit={...zero(),...available}, totals=zero();
  const decisions=jobs.map((j,i)=>{
    if(!j||typeof j!=='object'||Array.isArray(j)||Object.keys(j).some(k=>!['kind','mode','count'].includes(k))||typeof j.kind!=='string'||!own(ROUTES,j.kind)) throw Error('Unknown job at index '+i+'.');
    const {mode='any',count=1}=j;
    if(!['any','offline','included','paid','unpriced'].includes(mode)||!Number.isSafeInteger(count)||count<1||count>100) throw Error('Invalid mode or count at index '+i+'.');
    const routes=ROUTES[j.kind].filter(x=>mode==='any'||x.mode===mode);
    const picked=routes.find(x=>x.mode==='offline'||(x.mode==='included'&&totals[x.pool]+count<=limit[x.pool]));
    if(!picked){
      const included=routes.find(x=>x.mode==='included');
      const reason=included?(own(available,included.pool)?'included_allowance_insufficient':'included_allowance_unconfirmed'):routes.length?'paid_or_unpriced':'no_matching_route';
      return {index:i,kind:j.kind,status:'blocked',reason};
    }
    if(picked.pool) totals[picked.pool]+=count;
    return {index:i,kind:j.kind,status:'planned',route:picked.id,count,costMinor:0};
  });
  return {gate:SERVICE,brand:BRAND,foundation:FOUNDATION,status:decisions.every(d=>d.status==='planned')?'zero_cost_plan':'blocked',costMinor:0,allowanceUsed:totals,decisions,executes:false};
}
const json=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'}});
export async function handle(req){
  const path=new URL(req.url).pathname;
  if(req.method==='GET'&&path==='/health') return json({ok:true,service:SERVICE,brand:BRAND,foundation:FOUNDATION,version:'0.1.0',executes:false});
  if(req.method==='GET'&&path==='/v1/catalog') return json(ROUTES);
  if(req.method!=='POST'||path!=='/v1/plan') return json({error:'Not found'},404);
  if(!/^application\/json(?:\s*;|$)/i.test(req.headers.get('content-type')||'')) return json({error:'Use application/json'},415);
  const decoder=new TextDecoder('utf-8',{fatal:true});
  let text='',seen=0;
  try{
    if(!req.body) return json({error:'Body required'},400);
    const reader=req.body.getReader();
    for(;;){const {done,value}=await reader.read(); if(done) break; seen+=value.byteLength;if(seen>8192){await reader.cancel();return json({error:'Body too large'},413);}text+=decoder.decode(value,{stream:true});}
    text+=decoder.decode();
    return json(plan(JSON.parse(text)));
  }catch(e){return json({error:e instanceof SyntaxError?'Invalid JSON':e.message},400);}
}
export default {fetch:handle};
