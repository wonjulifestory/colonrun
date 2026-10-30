import json,os
T={'.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.html':'text/html; charset=utf-8','.webmanifest':'application/manifest+json','.json':'application/json'}
F={}
for f in os.listdir('public'):
  F['/'+f]=[open('public/'+f).read(),T[os.path.splitext(f)[1]]]
w='const F='+json.dumps(F,ensure_ascii=False)+';\n'+open('coach.js').read()+"""
export default{async fetch(r,env){let p=new URL(r.url).pathname;if(p==='/api/coach'){if(r.method!=='POST')return J({error:'POST only'},405);try{return await coach(r,env)}catch(e){return J({error:String(e).slice(0,150)},500)}}if(p==='/')p='/index.html';const f=F[p]||F['/index.html'];return new Response(f[0],{headers:{'content-type':f[1],'cache-control':'no-store, max-age=0'}})}}"""
open('worker.js','w').write(w)
