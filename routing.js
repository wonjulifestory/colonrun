// Server-only ORS adapter. Never expose keys, upstream response bodies or coordinate logs.
const ORS_URL='https://api.heigit.org/openrouteservice/v2/directions/foot-walking/geojson';
const ORS_IP=new Map();let ORS_GLOBAL=[];
const routeJSON=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'}});
async function routeReadJSON(message,limit){const reader=message.body?.getReader();if(!reader)throw Error('body');let size=0;const chunks=[];try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>limit){await reader.cancel();throw Error('size')}chunks.push(value)}}finally{reader.releaseLock()}const all=new Uint8Array(size);let at=0;for(const c of chunks){all.set(c,at);at+=c.byteLength}return JSON.parse(new TextDecoder().decode(all))}
function routePoint(p){return Array.isArray(p)&&p.length===2&&Number.isFinite(p[0])&&Number.isFinite(p[1])&&Math.abs(p[0])<85&&Math.abs(p[1])<=180}
function routeInput(points){if(!Array.isArray(points)||points.length<2||points.length>8||!points.every(routePoint))return false;let length=0;for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i];length+=Math.hypot((b[0]-a[0])*111.32,(b[1]-a[1])*111.32*Math.cos((a[0]+b[0])*Math.PI/360))}return length>0&&length<=20}
async function routing(req,env){
 if(req.method!=='POST')return routeJSON({error:'POST 요청만 지원해요.',code:'method'},405);
 if(req.headers.get('origin')!==new URL(req.url).origin)return routeJSON({error:'이 앱에서 요청해 주세요.',code:'origin'},403);
 if(!(req.headers.get('content-type')||'').startsWith('application/json'))return routeJSON({error:'입력 형식을 확인해 주세요.',code:'input'},415);
 if(Number(req.headers.get('content-length'))>2048)return routeJSON({error:'입력이 너무 길어요.',code:'input'},413);
 let input;try{input=await routeReadJSON(req,2048)}catch(e){return routeJSON({error:'경로 입력을 확인해 주세요.',code:'input'},e.message==='size'?413:400)}
 if(!input||!routeInput(input.points))return routeJSON({error:'가까운 출발점과 귀환점을 선택해 주세요.',code:'input'},400);
 if(!env?.ORS_API_KEY)return routeJSON({error:'지금 백업 경로를 이용할 수 없어요.',code:'unavailable'},503);
 const key=typeof env.ORS_API_KEY==='string'?env.ORS_API_KEY.trim():'';if(!key||/[^\x21-\x7e]/.test(key))return routeJSON({error:'백업 경로 설정을 확인해야 해요.',code:'unavailable',reason:'key_format'},503);
 const now=Date.now(),ip=req.headers.get('cf-connecting-ip')||'local';ORS_GLOBAL=ORS_GLOBAL.filter(t=>now-t<60000);const recent=(ORS_IP.get(ip)||[]).filter(t=>now-t<60000);
 if(recent.length>=8||ORS_GLOBAL.length>=30)return routeJSON({error:'경로 요청이 많아요. 잠시 후 다시 시도해 주세요.',code:'rate'},429);
 if(ORS_IP.size>=2000)for(const [key,times] of ORS_IP)if(times.every(t=>now-t>=60000))ORS_IP.delete(key);
 if(ORS_IP.size>=2000&&!ORS_IP.has(ip))return routeJSON({error:'잠시 후 다시 시도해 주세요.',code:'rate'},429);
 recent.push(now);ORS_IP.set(ip,recent);ORS_GLOBAL.push(now);
 const ac=new AbortController(),timer=setTimeout(()=>ac.abort(),12000);let stage='connect';
 try{
  const response=await fetch(ORS_URL,{method:'POST',redirect:'manual',headers:{'content-type':'application/json',Authorization:key},body:JSON.stringify({coordinates:input.points.map(p=>[p[1],p[0]]),instructions:false,elevation:false}),signal:ac.signal});
  stage='response';if(response.status===429)return routeJSON({error:'백업 경로 요청이 많아요. 잠시 후 다시 시도해 주세요.',code:'rate'},429);
  if(response.status===401||response.status===403)return routeJSON({error:'지금 백업 경로를 이용할 수 없어요.',code:'unavailable'},503);
  if(!response.ok){let data;try{data=await routeReadJSON(response,4096)}catch{}if([2009,2010].includes(data?.error?.code))return routeJSON({error:'선택한 지점 사이의 도보 경로를 찾지 못했어요.',code:'no_route'},422);return routeJSON({error:'백업 경로 서버가 응답하지 못했어요. 잠시 후 다시 시도해 주세요.',code:'upstream',upstreamStatus:response.status},502)}
  stage='decode';const data=await routeReadJSON(response,1000000),feature=data?.features?.[0],distance=feature?.properties?.summary?.distance,coordinates=feature?.geometry?.coordinates;
  if(feature?.geometry?.type!=='LineString'||!Number.isFinite(distance)||distance<=0||distance>20000||!Array.isArray(coordinates)||coordinates.length<2||coordinates.length>20000||!coordinates.every(c=>Array.isArray(c)&&c.length===2&&routePoint([c[1],c[0]])))return routeJSON({error:'백업 경로 정보를 확인하지 못했어요.',code:'invalid'},502);
  return routeJSON({provider:'openrouteservice',routes:[{distance,geometry:{type:'LineString',coordinates}}]});
 }catch(e){return routeJSON({reason:stage,kind:['TypeError','SyntaxError','RangeError','ReferenceError','AbortError'].includes(e.name)?e.name:'Error',error:ac.signal.aborted?'백업 경로 응답이 늦어지고 있어요. 다시 시도해 주세요.':'백업 경로에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.',code:ac.signal.aborted?'timeout':'upstream'},502)}finally{clearTimeout(timer)}
}
