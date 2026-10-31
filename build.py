import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent
T = {'.css':'text/css; charset=utf-8', '.js':'text/javascript; charset=utf-8',
     '.svg':'image/svg+xml', '.html':'text/html; charset=utf-8',
     '.webmanifest':'application/manifest+json', '.json':'application/json'}
files = {'/' + f.name: [f.read_text(encoding='utf-8'), T[f.suffix]]
         for f in sorted((ROOT / 'public').iterdir()) if f.is_file() and f.suffix in T}
worker = 'const F=' + json.dumps(files, ensure_ascii=False) + ';\n'
worker += (ROOT / 'public/planning.js').read_text(encoding='utf-8') + '\n'
worker += (ROOT / 'routing.js').read_text(encoding='utf-8-sig') + '\n'
worker += (ROOT / 'coach.js').read_text(encoding='utf-8') + '''
export default {async fetch(r,env) {
 const p=new URL(r.url).pathname;
 if(p==='/api/coach') {try{return await coach(r,env)}catch{return J({error:'요청을 처리하지 못했어요. 다시 시도해 주세요.'},500)}}
 if(p==='/api/route') {try{return await routing(r,env)}catch{return routeJSON({error:'경로를 처리하지 못했어요.',code:'internal'},500)}}
 if(!['GET','HEAD'].includes(r.method))return new Response('Method not allowed',{status:405});
 const file=F[p==='/'?'/index.html':p];
 if(!file)return new Response('Not found',{status:404});
 return new Response(r.method==='HEAD'?null:file[0],{headers:{'content-type':file[1],
 'cache-control':'no-store, max-age=0','x-content-type-options':'nosniff',
 'referrer-policy':'strict-origin-when-cross-origin','permissions-policy':'geolocation=(self)'}});
}};
'''
(ROOT / 'worker.js').write_text(worker, encoding='utf-8')
print('Built worker.js from public assets, shared planning and coach API.')
