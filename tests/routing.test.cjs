const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const payload={points:[[37.5665,126.978],[37.5666,126.979]]};
const result={features:[{properties:{summary:{distance:150}},geometry:{type:'LineString',coordinates:[[126.978,37.5665],[126.979,37.5666]]}}],metadata:{private:'must-not-appear'}};
function handler(fetcher){const sandbox={Response,Request,URL,Map,Date,TextDecoder,Uint8Array,AbortController,setTimeout,clearTimeout,fetch:fetcher};vm.createContext(sandbox);vm.runInContext(fs.readFileSync(require.resolve('../routing.js'),'utf8')+'\nthis.handle=routing;',sandbox);return sandbox.handle}
const req=(body=payload,extra={})=>new Request('https://colonrun.test/api/route',{method:'POST',headers:{origin:'https://colonrun.test','content-type':'application/json',...extra},body:JSON.stringify(body)});
const env={ORS_API_KEY:'unit-test-key'};
test('route proxy validates origin, method, type, body size and bounded coordinates before fetching',async()=>{
 let calls=0;const h=handler(async()=>{calls++;throw Error('unexpected')});
 assert.equal((await h(new Request('https://colonrun.test/api/route'),env)).status,405);
 assert.equal((await h(req(payload,{origin:'https://elsewhere.test'}),env)).status,403);
 assert.equal((await h(req(payload,{'content-type':'text/plain'}),env)).status,415);
 assert.equal((await h(req({value:'a'.repeat(3000)}),env)).status,413);
 for(const p of [null,{points:'bad'},{points:[[999,0],[0,0]]},{points:[[0,0],[70,100]]},{points:Array(9).fill([37,127])}])assert.equal((await h(req(p),env)).status,400);
 assert.equal(calls,0);
});
test('route proxy uses only fixed walking endpoint and server Authorization, returning sanitized geometry',async()=>{
 const h=handler(async(url,options)=>{assert.equal(url,'https://api.heigit.org/openrouteservice/v2/directions/foot-walking/geojson');assert.equal(options.headers.Authorization,env.ORS_API_KEY);assert.equal(options.redirect,'manual');assert.deepEqual(JSON.parse(options.body).coordinates,[[126.978,37.5665],[126.979,37.5666]]);return Response.json(result)});
 const response=await h(req({...payload,url:'https://elsewhere.test',profile:'driving-car'}),env);assert.equal(response.status,200);const data=await response.json();assert.equal(data.provider,'openrouteservice');assert.equal(data.routes[0].distance,150);assert.equal(JSON.stringify(data).includes('must-not-appear'),false);assert.equal(JSON.stringify(data).includes(env.ORS_API_KEY),false);
});
test('missing configuration, upstream authentication and errors never leak keys or raw responses',async()=>{
 const missing=handler(async()=>{throw Error('must not fetch')});assert.equal((await missing(req(),{})).status,503);
 for(const status of [302,401,403,500]){const h=handler(async()=>new Response('unit-test-key PRIVATE UPSTREAM',{status}));const r=await h(req(),env);assert.ok([502,503].includes(r.status));assert.equal((await r.text()).includes('PRIVATE'),false)}
 const h=handler(async()=>{throw Error('unit-test-key PRIVATE EXCEPTION')});assert.equal((await (await h(req(),env)).text()).includes('PRIVATE'),false);
});
test('provider quota and no-route errors are distinguished without retrying',async()=>{
 let calls=0;const h=handler(async()=>{calls++;return new Response('',{status:429})});const r=await h(req(),env);assert.equal(r.status,429);assert.equal((await r.json()).code,'rate');assert.equal(calls,1);
 const n=handler(async()=>Response.json({error:{code:2010,message:'private'}},{status:404}));assert.equal((await (await n(req(),env)).json()).code,'no_route');
});
test('malformed and oversized provider geometry is rejected',async()=>{
 for(const data of [{features:[]},{features:[{properties:{summary:{distance:20}},geometry:{type:'LineString',coordinates:[[126,37],['<script>',999]]}}]}]){const h=handler(async()=>Response.json(data));assert.equal((await h(req(),env)).status,502)}
 const large=handler(async()=>new Response('x'.repeat(1000001)));assert.equal((await large(req(),env)).status,502);
});
test('route proxy enforces per-IP request quota before upstream call',async()=>{
 let calls=0;const h=handler(async()=>{calls++;return Response.json(result)});for(let i=0;i<8;i++)assert.equal((await h(req(),env)).status,200);assert.equal((await h(req(),env)).status,429);assert.equal(calls,8);
});
