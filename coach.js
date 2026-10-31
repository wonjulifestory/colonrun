const MODELS=['@cf/meta/llama-3.3-70b-instruct-fp8-fast','@cf/google/gemma-3-12b-it'];
const RL=new Map();
const DN=['월','화','수','목','금','토','일'];
const J=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store'}});
const CP=globalThis.ColonPlan;
const SYS=`당신은 ColonRun(콜론런)의 운동 실천 코치입니다. 사용자는 운동이 좋다는 것은 알지만 어떤 운동을 얼마나 어떻게 할지 모릅니다. 일반인의 대장암 예방(prevent), 환자·생존자의 생존율 향상을 목표로 한 실천(crc)을 돕습니다.
허용 근거: WHO 2020, WCRF/AICR 2018, ACSM 2019 Campbell, CHALLENGE NEJM 2025. WHO의 성인 유산소 활동과 근력운동 목표는 따로 관리합니다. CHALLENGE는 보조항암치료를 마친 결장암 환자 연구이며 모든 치료 단계·직장암에 같은 효과를 보장하지 않습니다.
개인의 진단·치료·약물 변경이나 재활 처방을 하지 않습니다. LARS 관련 질문은 걷기의 초기 연구와 전문 골반저 재활을 구분하고 담당 의료진·재활 전문가에게 연결합니다. 확인하지 않은 출처·수치·동작 처방을 만들지 않습니다.
가슴통증, 어지러움, 평소와 다른 숨참, 열, 출혈, 심한 피로 등 현재 위험 증상이 있거나 안전이 불명확하면 disposition을 medical_review로 하고 휴식, 0분, plan:null로 답합니다. 부정·과거 표현과 현재 증상을 구분하고 모호하면 확인이 필요하다고 설명합니다. condition bad는 휴식, tired는 최대 10분 가벼운 걷기만 제안합니다. 위험 여부 판단을 단정하지 않습니다.
가능한 시간이 주어지면 초과하지 않습니다. 모든 모드 한 번 최대 60분. 준비와 마무리를 포함한 총 시간입니다. 못한 운동을 몰아 채우지 않습니다. 최근 기록은 이미 한 운동, 사용자 요청은 앞으로의 계획입니다. weekly plan은 사용자가 요청한 경우에만 제안하고 장기 목표와 구분합니다.
한국어로 어떤 운동·시간·체감 강도·다음 행동을 짧게 설명합니다. 정해진 숫자는 today의 최종 수치와 일치시킵니다. 의료진이 정한 운동 범위를 존중합니다. 아래 JSON 하나만 출력합니다.
{"disposition":"exercise|rest|medical_review","today":{"activity":"걷기|빠르게 걷기|가벼운 걷기|근력운동|휴식","minutes":20,"paceMinPerKm":10},"plan":{"days":[0,2,4],"minutes":20}|null,"message":"한국어 설명","safety":"주의할 점"|null,"sources":["WHO 2020"]}`;
async function coach(req,env){
 if(req.method!=='POST')return J({error:'POST 요청만 지원해요.'},405);
 const origin=req.headers.get('origin');if(origin&&origin!==new URL(req.url).origin)return J({error:'이 앱에서 요청해 주세요.'},403);
 const ip=req.headers.get('cf-connecting-ip')||'local',now=Date.now(),recent=(RL.get(ip)||[]).filter(t=>now-t<600000);
 if(recent.length>=12)return J({error:'요청이 많아요. 잠시 후 다시 시도해 주세요.'},429);
 recent.push(now);RL.set(ip,recent);if(RL.size>5000)for(const [key,times] of RL){if(times.every(t=>now-t>=600000))RL.delete(key)}
 if(Number(req.headers.get('content-length'))>8192)return J({error:'입력이 너무 길어요.'},413);
 let c;try{const body=await req.text();if(body.length>8192)return J({error:'입력이 너무 길어요.'},413);c=JSON.parse(body)}catch{return J({error:'입력 형식을 확인해 주세요.'},400)}
 if(!c||typeof c!=='object'||Array.isArray(c)||typeof c.text!=='string'||!c.text.trim()||c.text.length>300)return J({error:'질문은 1–300자로 입력해 주세요.'},400);
 const mode=c.mode==='crc'?'crc':'prevent';
 const context={mode,goal:CP.number(c.goal,0,1800,0),done:CP.number(c.done,0,10000,0),unit:mode==='crc'?'MET-시간':'분',weekday:Number.isInteger(c.weekday)&&c.weekday>=0&&c.weekday<7?DN[c.weekday]:'',availableMinutes:CP.number(c.availableMinutes,5,60,null),condition:['good','tired','bad'].includes(c.condition)?c.condition:'good',pace:CP.number(c.pace,5,30,10),plan:CP.weeklyPlan(c.plan),recent:Array.isArray(c.recent)?c.recent.slice(0,5).filter(s=>s&&typeof s==='object').map(s=>({daysAgo:CP.number(s.daysAgo,0,365,0),act:String(s.act||'').slice(0,15),min:CP.number(s.min,0,600,0),rpe:CP.number(s.rpe,0,10,0)})):[]};
 if(context.condition==='bad')return J({...CP.normalizeProposal({disposition:'rest',today:{activity:'휴식',minutes:0},message:'오늘은 운동을 쉬고 몸 상태를 확인하세요. 증상이 지속되면 담당 의료진과 상의하세요.',safety:'가슴 통증이나 심한 호흡곤란 등 급한 증상이 있으면 즉시 응급 도움을 받으세요.'},context),fallback:true});
 if(!env||!env.AI)return J({error:'지금 AI에 연결할 수 없어요.'},503);
 for(const model of MODELS){let timeout;try{
  const result=await Promise.race([env.AI.run(model,{messages:[{role:'system',content:SYS},{role:'user',content:JSON.stringify(context)+'\n질문: '+c.text}],max_tokens:700,temperature:0.3}),new Promise((_,reject)=>{timeout=setTimeout(()=>reject(new Error('timeout')),10000)})]);
  const response=typeof result.response==='string'?result.response:JSON.stringify(result.response),raw=JSON.parse(response.slice(response.indexOf('{'),response.lastIndexOf('}')+1));
  if(!['exercise','rest','medical_review'].includes(raw.disposition))throw new Error('Missing disposition');
  const clean=CP.normalizeProposal(raw,context);
  if(clean.adjusted)clean.message='가능한 시간과 오늘 몸 상태에 맞춰 아래 시간으로 조정했어요. 준비와 마무리까지 포함한 계획을 확인해 주세요.';
  if(clean.disposition!=='exercise')clean.plan=null;
  if(mode==='crc'&&!clean.safety)clean.safety='의료진과 정한 운동 범위에서 진행하고, 새로운 증상이 생기면 멈춰 주세요.';
  return J({...clean,model});
 }catch{}finally{clearTimeout(timeout)}}
 return J({error:'AI 답변을 확인하지 못했어요. 기본 계획을 이용하거나 다시 시도해 주세요.'},502);
}
