import fs from 'fs';
const T=process.env.CLOUDFLARE_PAGES_TOKEN,A='733be18f175df47f892c0b8408884d04',N=process.argv[2]||'oneul-jungangdo';
const api=(p,o={})=>fetch('https://api.cloudflare.com/client/v4/accounts/'+A+p,{...o,headers:{Authorization:'Bearer '+T,...(o.json?{'content-type':'application/json'}:{})},body:o.json?JSON.stringify(o.json):o.body}).then(r=>r.json());
let g=await api('/pages/projects/'+N);
if(!g.success){g=await api('/pages/projects',{method:'POST',json:{name:N,production_branch:'main'}});console.log('create',g.success,JSON.stringify(g.errors))}
const pa=await api('/pages/projects/'+N,{method:'PATCH',json:{deployment_configs:{production:{compatibility_date:'2026-10-01',ai_bindings:{AI:{}}},preview:{compatibility_date:'2026-10-01',ai_bindings:{AI:{}}}}}});console.log('patch',pa.success,JSON.stringify(pa.errors));
const fd=new FormData();fd.append('manifest','{}');fd.append('branch','main');fd.append('_worker.js',new Blob([fs.readFileSync('worker.js','utf8')],{type:'application/javascript+module'}),'_worker.js');
const d=await api('/pages/projects/'+N+'/deployments',{method:'POST',body:fd});console.log('deploy',d.success,JSON.stringify(d.errors),d.result&&d.result.url,pa.result&&pa.result.subdomain);
