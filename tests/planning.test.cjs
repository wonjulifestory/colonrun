const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const P=require('../public/planning.js');
const proposal={disposition:'exercise',today:{activity:'빠르게 걷기',minutes:50,paceMinPerKm:10},message:'50분 운동',plan:{days:[0,2,4],minutes:20},sources:['WHO 2020']};
test('limited time and tired condition produce a consistent short walking plan',()=>{
 const p=P.normalizeProposal(proposal,{condition:'tired',availableMinutes:20});
 assert.equal(p.today.minutes,10);assert.equal(p.today.distanceKm,1);assert.equal(p.today.activity,'가벼운 걷기');assert.equal(p.adjusted,true);
});
test('rest and medical review never retain exercise or a weekly plan',()=>{
 for(const disposition of ['rest','medical_review']){
  const p=P.normalizeProposal({...proposal,disposition});
  assert.equal(p.today.minutes,0);assert.equal(p.today.distanceKm,null);assert.equal(p.today.activity,'휴식');assert.equal(p.plan,null);
 }
 assert.equal(P.normalizeProposal(proposal,{condition:'bad'}).today.minutes,0);
});
test('invalid model fields cannot become durations, HTML sources, or fractional weekdays',()=>{
 assert.throws(()=>P.normalizeProposal({...proposal,today:{activity:'빠르게 걷기',minutes:'<script>'}}));
 const p=P.normalizeProposal({...proposal,sources:'not an array',plan:{days:[-1,0,0,2.5,6,8],minutes:20}});
 assert.deepEqual(p.sources,[]);assert.deepEqual(p.plan,{days:[0,6],minutes:20});
 assert.equal(P.weeklyPlan({days:[1],minutes:Infinity}),null);
});
test('all guide phases fit inside available time, including the smallest plan',()=>{
 for(const min of [5,10,20,30,60]){
  const p=P.dailyPlan({plannedMinutes:600,availableMinutes:min});
  assert.equal(p.minutes,min);assert.equal(P.guide(p).reduce((s,x)=>s+x.minutes,0),min);
 }
 assert.deepEqual(P.guide(P.dailyPlan({condition:'bad'})),[]);
});
function handler(){const sandbox={Response,Request,URL,Map,Date,setTimeout,clearTimeout,ColonPlan:P};vm.createContext(sandbox);vm.runInContext(fs.readFileSync(require.resolve('../coach.js'),'utf8')+'\nthis.handle=coach',sandbox);return sandbox.handle}
const req=(data,headers={})=>new Request('http://localhost/api/coach',{method:'POST',headers:{'content-type':'application/json',...headers},body:JSON.stringify(data)});
test('API validates malformed context, size and cross-origin requests',async()=>{
 const h=handler();assert.equal((await h(req(null),{})).status,400);
 assert.equal((await h(req({text:'x'.repeat(9000)}),{})).status,413);
 assert.equal((await h(req({text:'hello'},{origin:'https://elsewhere.test'}),{})).status,403);
 assert.equal((await h(req({text:'20분',recent:'malformed',plan:{days:'bad'}}),{})).status,503);
});
test('bad condition is a deterministic stop even when the model is unavailable',async()=>{
 const j=await (await handler()(req({text:'운동하고 싶어',condition:'bad'}),{})).json();
 assert.equal(j.disposition,'rest');assert.equal(j.today.minutes,0);assert.equal(j.plan,null);
});
test('API normalizes a real handler response and omits untrusted model sources',async()=>{
 const env={AI:{run:async()=>({response:JSON.stringify({...proposal,sources:['WHO 2020','fake source']})})}};
 const r=await handler()(req({text:'피곤해',condition:'tired',recent:[],availableMinutes:20}),env),j=await r.json();
 assert.equal(r.status,200);assert.equal(j.today.minutes,10);assert.equal(j.today.distanceKm,1);assert.deepEqual(j.sources,['WHO 2020']);assert.doesNotMatch(j.message,/50분/);
});
test('invalid or failing model cannot leak exception text or produce an exercise card',async()=>{
 const r=await handler()(req({text:'20분'}),{AI:{run:async()=>{throw new Error('PRIVATE_FAKE_SECRET')}}});
 assert.equal(r.status,502);assert.doesNotMatch(await r.text(),/PRIVATE_FAKE_SECRET/);
 const missing=await handler()(req({text:'20분'}),{AI:{run:async()=>({response:JSON.stringify({today:{activity:'빠르게 걷기',minutes:20}})})}});
 assert.equal(missing.status,502);
});
