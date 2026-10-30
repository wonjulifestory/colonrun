const MODELS=['@cf/meta/llama-3.3-70b-instruct-fp8-fast','@cf/google/gemma-3-12b-it'];
const RL=new Map();
const DN=['월','화','수','목','금','토','일'];
const J=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store'}});
function parseText(t){const o={};let m=t.match(/(\d+(?:\.\d+)?)\s*(km|킬로|키로|㎞)/i);if(m)o.km=+m[1];else if((m=t.match(/(\d{3,5})\s*m(?![a-z])|(\d{3,5})\s*미터/i)))o.km=+(m[1]||m[2])/1000;
 m=t.match(/(\d+(?:\.\d+)?)\s*시간(?:\s*(\d+)\s*분)?/);if(m)o.min=+m[1]*60+(+m[2]||0);else if((m=t.match(/(\d+)\s*분(?!\s*\/)/)))o.min=+m[1];
 m=t.match(/(\d+(?:\.\d+)?)\s*분\s*(?:\/|per|에)\s*(?:1\s*)?(?:km|킬로)/i);if(m){o.pace=+m[1];if(o.min===+m[1]&&!/분\s*동안/.test(t))delete o.min}
 if(o.km&&o.min&&!o.pace)o.pace=Math.round(o.min/o.km*10)/10;return o}
const SYS=`당신은 'ColonRun(콜론런)' 앱의 운동 코치입니다. 대장암 예방(prevent) 또는 대장암 생존자(crc) 사용자가 주간 중강도 운동 목표를 달성하도록 돕습니다.
근거(이 밖의 출처는 쓰지 마세요): WHO 2020(주 150-300분 중강도 + 주2일 근력), WCRF/AICR 2018(신체활동은 결장암 위험을 낮춤, '확실' 근거), ACSM 2019 Campbell(생존자: 중강도 유산소 주3회 30분 + 근력 주2회, 움직이지 않는 것 피하기), CHALLENGE NEJM 2025(결장암 생존자: 평소보다 주 10 MET-시간 이상 추가, 빠르게 걷기≈4 MET, 무병생존 HR 0.72).
규칙: 진단이나 치료 지시를 하지 마세요. 가슴 통증, 어지러움, 심한 숨참, 열, 출혈, 심한 피로는 운동을 멈추고 담당 의료진과 상의하라고 안내하세요. condition이 'bad'이면 휴식이나 아주 가벼운 움직임만, 'tired'면 10분씩 가볍게. 생존자(crc)는 하루 60분을 넘기지 말고 safety 문장을 꼭 넣으세요. 사용자 말은 '앞으로 하고 싶은 것'이지 이미 한 운동이 아닙니다(이미 한 운동은 done·recent에만 있음). 사용자가 거리·시간을 말하면 그 값을 존중하되 안전 범위로 조정하세요.
자신을 소개할 때는 ColonRun 코치라고 하세요. 한자·일본어 없이 한글만 쓰세요. activity는 '걷기','빠르게 걷기','가벼운 걷기','근력운동','휴식' 중 하나. 반드시 JSON 하나만 출력: {"today":{"activity":"빠르게 걷기","minutes":정수,"distanceKm":숫자|null,"paceMinPerKm":숫자|null},"plan":{"days":[0-6 요일 정수, 0=월],"minutes":정수}|null,"message":"따뜻한 한국어 3-5문장, 존댓말","safety":"한 문장"|null,"sources":["WHO 2020" 등]}`;
async function coach(req,env){
 const ip=req.headers.get('cf-connecting-ip')||'x',now=Date.now();const a=(RL.get(ip)||[]).filter(t=>now-t<600000);if(a.length>=12)return J({error:'요청이 너무 많아요. 10분 뒤에 다시 해 주세요.'},429);a.push(now);RL.set(ip,a);if(RL.size>5000)RL.clear();
 let c;try{c=await req.json()}catch(e){return J({error:'잘못된 요청'},400)}
 const mode=c.mode==='crc'?'crc':'prevent',text=String(c.text||'').slice(0,300),p=parseText(text);
 const ctx={mode,goal:+c.goal||0,unit:String(c.unit||'').slice(0,10),done:+c.done||0,sessionsDone:+c.sessionsDone||0,strengthDays:+c.strengthDays||0,today:DN[+c.weekday]||'',plan:c.plan&&{days:(c.plan.days||[]).slice(0,7).map(Number),min:+c.plan.min||0},paceMinPerKm:+c.pace||10,condition:['good','tired','bad'].includes(c.condition)?c.condition:null,recent:(c.recent||[]).slice(0,5).map(s=>({daysAgo:+s.daysAgo,act:String(s.act).slice(0,10),min:+s.min,rpe:+s.rpe})),parsedFromText:p};
 if(!env||!env.AI)return J({error:'AI 사용 불가'},503);
 let out,model,err;
 for(const m of MODELS){try{const r=await env.AI.run(m,{messages:[{role:'system',content:SYS},{role:'user',content:'상황(JSON): '+JSON.stringify(ctx)+'\n사용자 말: '+text}],max_tokens:700,temperature:0.4});
  let s=typeof r.response==='string'?r.response:JSON.stringify(r.response);const i=s.indexOf('{'),k=s.lastIndexOf('}');out=JSON.parse(s.slice(i,k+1));model=m;break}catch(e){err=String(e).slice(0,120)}}
 if(!out)return J({error:'AI 응답 실패: '+err},502);
 const t=out.today||{};const cap=mode==='crc'?60:90,pace=p.pace||+t.paceMinPerKm||ctx.paceMinPerKm;
 let km=p.km||+t.distanceKm||null,min=p.min||+t.minutes||null;if(!min&&km)min=Math.round(km*pace);if(!km&&min)km=Math.round(min/pace*10)/10;
 if(ctx.condition==='bad'){min=Math.min(min||10,10);km=null}else if(ctx.condition==='tired')min=Math.min(min||20,20);
 if(min)min=Math.max(5,Math.min(cap,Math.round(min)));if(km)km=Math.max(0.3,Math.min(cap/ (pace||10)*1.2,Math.round(km*10)/10));
 const plan=out.plan&&Array.isArray(out.plan.days)?{days:[...new Set(out.plan.days.map(Number).filter(d=>d>=0&&d<7))],minutes:Math.max(10,Math.min(cap,+out.plan.minutes||0))}:null;
 let safety=out.safety?String(out.safety).slice(0,200):null;if(mode==='crc'&&!safety)safety='가슴 통증·어지러움·심한 숨참이 있으면 바로 멈추고 담당 의료진과 상의하세요.';
 return J({model,today:{activity:['걷기','빠르게 걷기','가벼운 걷기','근력운동','휴식'].includes(t.activity)?t.activity:(ctx.condition?'가벼운 걷기':'빠르게 걷기'),minutes:min,distanceKm:km,paceMinPerKm:km&&min?Math.round(min/km*10)/10:pace},plan:plan&&plan.days.length?plan:null,message:String(out.message||'').replace(/[\u3040-\u30ff\u4e00-\u9fff]/g,'').slice(0,800),safety,sources:(out.sources||[]).slice(0,4).map(x=>String(x).slice(0,40)),parsed:p})}
