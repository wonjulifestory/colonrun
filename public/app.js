'use strict';
const Plan=globalThis.ColonPlan;
let activeView='home';
const K='modex.v1',$=s=>document.querySelector(s),app=$('#app');
const D={setup:false,mode:'prevent',age:60,rest:'',goalMin:150,goalSess:3,baseMet:0,goalMet:10,cond:{},theme:'auto',sessions:[],reviewed:{},celebrated:{},level:'intermediate',prog:{stage:0,minutes:15},courseFromHere:null,homeStart:null};
// 초급: 코치가 강도·시간을 정하고 걷기 코스를 자동으로 만들어요. 중급: 직접 코스를 짜요. 기존 사용자는 중급으로 유지해요.
const BEG={maxMinutes:40,stepMinutes:5,stages:['가벼운 걷기','빠르게 걷기'],stageNames:['경강도','중강도']};
let S;try{S=Object.assign({},D,JSON.parse(localStorage.getItem(K)||'{}'))}catch(e){S={...D}}
// 데이터 이전: 예전 '암 생존자'(survivor)와 '삶의 질'(qol) 모드 → 대장암 생존자(crc). 평소 운동량이 없으면 홈에서 물어봄
if(S.mode==='survivor'||S.mode==='qol'){S.mode='crc';if(!S.baseSet){S.needBase=true;S.goalMet=5;S.goalSess=Math.max(3,S.goalSess||3)}delete S.ctype;localStorage.setItem(K,JSON.stringify(S))}if(!['prevent','crc'].includes(S.mode))S.mode='prevent';
// 모드별 설정. design: 권고를 바탕으로 앱에서 정한 값
const M={
 prevent:{name:'대장암 예방',icon:'🛡️',desc:'일반인 · 대장(결장)암 위험을 낮추는 활동량',opts:[[150,3,'주 150분 중강도 · 주 3일 기본 계획'],[225,3,'주 225분 중강도 · 운동하는 날 늘리기'],[300,5,'주 300분 중강도 · 활동량 늘리기']],def:0,cap:60,step:30,top:300,safe:false},
 crc:{name:'대장암 생존자',icon:'🎯',desc:'생존율 향상을 목표로, 치료 후 운동을 꾸준히',safe:true,cap:60}};
const MET={'걷기':3,'빠르게 걷기':4,'조깅':7,'자전거':6,'수영':6,'근력운동':3.5,'기타':4};
const isC=()=>S.mode==='crc';
const save=()=>localStorage.setItem(K,JSON.stringify(S));
const ACTS=['걷기','빠르게 걷기','조깅','자전거','수영','근력운동','기타'];
const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const ymd=x=>`${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`;
function wk(d=new Date()){const x=new Date(d);x.setHours(0,0,0,0);x.setDate(x.getDate()-((x.getDay()+6)%7));return ymd(x)}
function prevWk(){const d=new Date(wk()+'T00:00');d.setDate(d.getDate()-7);return wk(d)}
const lvl=r=>r>=7?'vig':r>=5?'mod':'light';
const effort=s=>Math.min(s.min,Plan.number(s.effortMin,0,600,s.min));
const credit=s=>s.act==='근력운동'?0:lvl(s.rpe)==='vig'?effort(s)*2:lvl(s.rpe)==='mod'?effort(s):0;
const metH=s=>s.act==='근력운동'||s.rpe<5?0:Math.round((MET[s.act]||4)*effort(s)/60*10)/10;
const r1=x=>Math.round(x*10)/10;
// 진행값: crc 모드는 MET-시간(평소 대비 추가분), 나머지는 인정 분
const G=()=>isC()?r1(S.baseMet+S.goalMet):S.goalMin,U=()=>isC()?'MET-시간':'분';
function stats(w=wk()){const ss=S.sessions.filter(s=>wk(new Date(s.date))===w);const mins=ss.reduce((a,s)=>a+credit(s),0),met=r1(ss.reduce((a,s)=>a+metH(s),0));const m=isC()?met:mins;
 const sd=new Set(ss.filter(s=>s.act==='근력운동').map(s=>ymd(new Date(s.date)))).size;return{ss,m,mins,met,n:ss.filter(s=>credit(s)>0).length,sd}}
function streak(){let n=0,w=new Date(wk()+'T00:00');if(stats().m<G())w.setDate(w.getDate()-7);
 while(stats(wk(w)).m>=G()&&n<520){n++;w.setDate(w.getDate()-7)}return n}
const hrz=()=>{const max=220-S.age,r=+S.rest;if(r>0){const h=max-r;return[Math.round(r+h*.4),Math.round(r+h*.59),'여유심박(카보넨) 40–59%']}return[Math.round(max*.64),Math.round(max*.76),'최대심박의 64–76%']};
function applyTheme(){document.documentElement.dataset.theme=S.theme;$('#modeLabel').textContent=S.setup?M[S.mode].icon+' '+M[S.mode].name:''}
function modal(h){const m=$('#modal');m.innerHTML=`<div class="card">${h}</div>`;m.hidden=false}
const close=()=>{$('#modal').hidden=true};
const SAFE=`<div class="card note"><h2>⚠️ 안전 안내</h2><p>운동 시작 전 담당 의료진과 상의하세요. <b>가슴 통증, 어지러움, 평소와 다른 숨참</b>이 있으면 즉시 멈추세요.</p><p>혈구 수치가 낮을 때(감염·출혈 위험), 손발 저림(말초신경병증, 넘어짐 주의), 장루, 뼈 전이가 있다면 특히 의료진과 운동 종류를 정하세요.</p></div>`;
function setup(step=1,t={}){document.getElementById('nav').hidden=true;
 if(step===1){app.innerHTML=`<div class="card hero"><p class="tag">운동의 근거를 오늘의 실천으로</p><h2>어떤 운동을, 얼마나,<br>어떻게 해야 할까요?</h2><p>목적을 정하면 오늘 할 운동과 시간, 수행 방법을 함께 알려드려요.</p></div>
 <div class="card"><h2>운동의 목적을 골라주세요</h2>${Object.entries(M).map(([k,m])=>`<button class="ghost" data-m="${k}" style="text-align:left">${m.icon} ${m.name}<br><small style="font-weight:400">${m.desc}</small></button>`).join('')}<p class="mut small">설정은 나중에 바꿀 수 있어요. 운동 기록은 이 기기에 저장해요.</p></div>`;
  app.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>setup(2,{mode:b.dataset.m}))}
 if(step===2){app.innerHTML=`${M[t.mode].safe?SAFE:''}<div class="card"><h2>몸 정보</h2><label>나이</label><input id="age" type="number" inputmode="numeric" value="${S.age}"><label>안정 시 심박수 (선택, 아침에 앉아서 1분)</label><input id="rest" type="number" inputmode="numeric" placeholder="예: 70"><label for="lv">운동 수준</label><select id="lv"><option value="beginner">초급 · 코치가 운동과 걷기 코스를 정해줘요</option><option value="intermediate">중급 · 직접 코스를 짜요</option></select><button id="n">다음</button></div>`;
  $('#lv').value=S.setup?S.level:'beginner';
  $('#n').onclick=()=>{const a=+$('#age').value,r=$('#rest').value,lv=$('#lv').value;if(!Number.isInteger(a)||a<18||a>100)return alert('성인용 안내예요. 나이(18–100세)를 확인해 주세요');if(r!==''&&Plan.number(r,30,120,null)===null)return alert('안정 시 심박수를 확인해 주세요 (30–120)');setup(3,{...t,age:a,rest:r,level:lv})}}
 if(step===3&&t.mode==='crc'){app.innerHTML=`<div class="card"><h2>🎯 평소 운동량 알아보기</h2><p>치료 후 운동은 담당 의료진과 범위를 정해 주세요. CHALLENGE 시험은 보조항암치료를 마친 결장암 환자에서 <b>평소보다 주 10 MET-시간 이상 더</b> 운동하는 것을 목표로 했어요. 빠르게 걷기(약 4 MET) 1시간 = 4 MET-시간이에요.</p>
  <label>지금 일주일에 빠르게 걷기 등 중강도 이상 운동을 몇 분 하시나요?</label><input id="bm" type="number" inputmode="numeric" value="0">
  <h2 style="margin-top:16px">시작 목표</h2><button class="ghost sel" data-g="10">CHALLENGE 목표: 평소보다 주 +10 MET-시간<br><small style="font-weight:400">빠르게 걷기 약 150분 추가 (예: 50분 × 3회)</small></button><button class="ghost" data-g="5">천천히: 주 +5 MET-시간부터<br><small style="font-weight:400">달성하면 매주 +2.5씩 올려 +10까지</small></button><button id="go">시작하기</button></div>`;
  let g=10;app.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>{g=+b.dataset.g;app.querySelectorAll('[data-g]').forEach(x=>x.classList.remove('sel'));b.classList.add('sel')});
  $('#go').onclick=()=>{const bm=Plan.number($('#bm').value,0,1800,null);if(bm===null)return alert('평소 운동 시간을 확인해 주세요 (0–1800분)');Object.assign(S,t,{baseSet:true,needBase:false,baseMet:r1(bm/60*4),goalMet:g,goalMin:Math.round(g/4*60),goalSess:3,setup:true});save();go('home')}}
 else if(step===3){const md=M[t.mode],opts=md.opts;
  app.innerHTML=`<div class="card"><h2>🎯 이번 주 목표를 정해요</h2><p class="mut">${'WHO 2020 권고는 주 150–300분 중강도(또는 75–150분 고강도) + 주 2일 근력운동이에요.'}</p>${opts.map((o,i)=>`<button class="ghost${i===md.def?' sel':''}" data-i="${i}">${o[2]}</button>`).join('')}
  <label>직접 정하기 (분/주)</label><input id="gm" type="number" value="${opts[md.def][0]}"><label>운동 횟수 (회/주)</label><input id="gs" type="number" value="${opts[md.def][1]}"><button id="go">시작하기</button></div>`;
  app.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{const o=opts[b.dataset.i];$('#gm').value=o[0];$('#gs').value=o[1];app.querySelectorAll('[data-i]').forEach(x=>x.classList.remove('sel'));b.classList.add('sel')});
  $('#go').onclick=()=>{const gm=Plan.number($('#gm').value,10,600,null),gs=Plan.number($('#gs').value,1,7,null);if(gm===null||!Number.isInteger(gs))return alert('목표는 10–600분, 횟수는 1–7회로 입력해 주세요');Object.assign(S,t,{goalMin:gm,goalSess:gs,setup:true});save();go('home')}}}

function todayWorkout(){
 const td=ymd(new Date()),prefs=S.todayPrefs&&S.todayPrefs.date===td?S.todayPrefs:{},beg=S.level==='beginner';
 const plan=Plan.dailyPlan({plannedMinutes:beg?S.prog.minutes:planDays().includes((new Date().getDay()+6)%7)?sessMin():20,availableMinutes:prefs.minutes,condition:S.cond[td]||'good',activity:beg?BEG.stages[S.prog.stage]:null});
 return plan;
}
// 초급 진행: 이번 주 걷기를 계획 횟수만큼 끝냈는지로 확인(가벼운 강도는 주간 분에 합산하지 않으므로)
const begPlanned=()=>planDays().length;
const begDone=(w=wk())=>{const min=S.prog.minutes*0.8;return S.sessions.filter(s=>wk(new Date(s.date))===w&&['걷기','빠르게 걷기'].includes(s.act)&&s.min>=min).length};
// 몸 반응: 지난주 초급 걷기의 체감 강도(RPE) 평균. 7 이상이면 올리지 않고 유지를 제안한다.
const begRpe=(w)=>{const ss=S.sessions.filter(s=>wk(new Date(s.date))===w&&['걷기','빠르게 걷기'].includes(s.act));return ss.length?ss.reduce((a,s)=>a+s.rpe,0)/ss.length:null};
function begReview(p){const done=begDone(p),planned=begPlanned(),stage=S.prog.stage,min=S.prog.minutes,rpe=begRpe(p);let ok=done>=planned;
 const hard=rpe!==null&&rpe>=7;
 let ask='';
 if(hard)ask=`<p>지난주는 많이 힘들었다고 기록하셨어요(평균 강도 ${rpe.toFixed(1)}). 이번 주는 올리지 않고 지금 강도와 시간을 그대로 유지해요. 편하게 느껴지면 다시 물어볼게요.</p><button class="ghost" data-up="keep">확인</button>`;
 else if(ok&&stage===0)ask=`<p>경강도(가벼운 걷기)를 해냈어요. <b>중강도(빠르게 걷기)</b>로 천천히 올려볼까요? 시간은 그대로 두고 시작해요.</p><button data-up="stage">중강도로 올리기</button><button class="ghost" data-up="keep">지금 강도 유지</button>`;
 else if(ok&&min<BEG.maxMinutes)ask=`<p>계획을 모두 해냈어요. 운동 시간을 <b>${min+BEG.stepMinutes}분</b>으로 ${BEG.stepMinutes}분만 늘려볼까요?</p><button data-up="min">${min+BEG.stepMinutes}분으로 늘리기</button><button class="ghost" data-up="keep">지금 시간 유지</button>`;
 else ask=`<p>${ok?'지금 강도와 시간을 잘 지키고 있어요. 꾸준히 이어가요.':'이번 주는 같은 계획으로 한 번 더 해봐요. 무리하지 않아도 괜찮아요.'}</p><button class="ghost" data-up="keep">확인</button>`;
 return`<div class="card"><h2>📅 지난주 돌아보기</h2><p>지난주 걷기 <b>${done}회</b> / 계획 ${planned}회 ${ok?'— 달성했어요! 👏':'— 아쉽지만 괜찮아요.'}</p>${ask}</div>`}
function begUpgrade(k){if(k==='stage')S.prog.stage=1;else if(k==='min')S.prog.minutes=Math.min(BEG.maxMinutes,S.prog.minutes+BEG.stepMinutes)}
// 초급 걷기 코스: 현재 위치 기준인지 먼저 확인하고, 아니면 설정의 출발지를 쓴다. 설정이 없으면 설정으로 안내한다.
function begCourse(t){if(S.courseFromHere===null||S.courseFromHere===undefined){modal(`<h2>걷기 코스</h2><p>현재 위치를 기준으로 걷기 코스를 만들까요?</p><button id="cy">네, 현재 위치 기준</button><button class="ghost" id="cn">아니요, 다른 출발지를 쓸게요</button><button class="ghost" id="cx">돌아가기</button>`);
 $('#cy').onclick=()=>{S.courseFromHere=true;save();close();begOpen(t)};$('#cn').onclick=()=>{S.courseFromHere=false;save();close();begOpen(t)};$('#cx').onclick=close;return}
 begOpen(t)}
function begOpen(t){if(!S.courseFromHere&&!validPoint(S.homeStart)){modal(`<h2>출발지를 정해 주세요</h2><p>설정에서 걷기를 시작할 곳을 지도에서 한 번 정해 두면, 그 곳을 기준으로 코스를 만들어 드려요.</p><button id="ss2">설정에서 출발지 정하기</button><button class="ghost" id="sc">닫기</button>`);$('#ss2').onclick=()=>{close();go('settings')};$('#sc').onclick=close;return}
 CR.target={min:t.minutes,km:r1(t.minutes/(S.pace||10)),pace:S.pace||10,activity:t.activity};CR.autoBeg=true;go('course')}
function begAuto(){if(S.courseFromHere){CR.autoDraw=true;$('#cloc').click();return}if(validPoint(S.homeStart)){setCoursePoint('start',[...S.homeStart]);draw()}}
function saveHomeStart(){if(!validPoint(CR.start))return;S.homeStart=[...CR.start];CR.setHome=false;save();go('settings')}
function suggest(){const t=todayWorkout();return t.minutes?`오늘 ${t.minutes}분 ${t.activity}`:t.reason}
function guideHTML(t){const steps=Plan.guide(t);return steps.length?`<div class="workout-facts"><div><span>어떤 운동</span><b>${esc(t.activity)}</b></div><div><span>얼마나</span><b>총 ${t.minutes}분</b></div></div><ol class="workout-steps">${steps.map(s=>`<li><b>${s.name} ${s.minutes}분</b><span>${s.how}</span></li>`).join('')}</ol><p class="mut small">준비와 마무리까지 포함한 시간이에요. 주간 목표에는 실제 중강도 이상으로 움직인 시간을 따로 기록해요.</p>`:''}
function startWorkout(t){
 if(!t||t.activity==='휴식'||!t.minutes)return;if(S.cond[ymd(new Date())]==='bad'){go('home');return}
 if(T.run||T.acc>0){go('timer');return}
 modal(`<h2>운동 전 몸 상태 확인</h2><p>지금 가슴 통증, 어지러움, 평소와 다른 숨참, 열·출혈 또는 심한 피로가 있나요?</p>${isC()?'<p class="mut">치료 중이거나 수술 후라면 의료진과 정한 운동 범위 안에서 진행하세요.</p>':''}<button id="safeYes">증상이 있어요 · 오늘 쉬기</button><button class="ghost" id="safeNo">증상 없고 운동 가능해요 · 시작</button><button class="ghost" id="safeCancel">돌아가기</button>`);
 $('#safeYes').onclick=()=>{S.cond[ymd(new Date())]='bad';save();close();go('home')};
 $('#safeCancel').onclick=close;
 $('#safeNo').onclick=()=>{close();T.act=t.activity==='가벼운 걷기'?'걷기':t.activity;T.plan={...t};T.acc=0;T.next=600;T.t0=Date.now();T.run=true;clearInterval(T.iv);T.iv=setInterval(tick,1000);go('timer')};
}

function nextGoal(ok){if(!ok)return G();if(isC())return S.goalMet<10?r1(S.baseMet+Math.min(10,S.goalMet+2.5)):G();const md=M[S.mode];return S.goalMin<md.top?Math.min(md.top,S.goalMin+md.step):S.goalMin}
function setGoal(v){if(isC()){S.goalMet=Math.max(1,r1(v-S.baseMet));S.goalMin=Math.round(S.goalMet/4*60)}else S.goalMin=v}

function review(){const p=prevWk();if(S.reviewed[p])return'';if(S.level==='beginner'){return S.sessions.some(s=>ymd(new Date(s.date))<wk())?begReview(p):''}const st=stats(p);if(!S.sessions.length||!st.ss.length&&!S.sessions.some(s=>ymd(new Date(s.date))<wk()))return'';
 const g=G(),u=U(),ok=st.m>=g,next=nextGoal(ok),low=isC()?r1(Math.max(S.baseMet+2.5,g-2.5)):Math.max(30,g-30);
 return`<div class="card"><h2>📅 지난주 돌아보기</h2><p>지난주 <b>${st.m}${u}</b> / 목표 ${g}${u} ${ok?'— 달성했어요! 👏':'— 아쉽지만 괜찮아요.'}</p>
 <p>${ok?(next>g?`다음 주는 <b>${next}${u}</b>으로 올려볼까요?`:(isC()?'CHALLENGE 목표(평소 +10)를 지키고 있어요. 꾸준히 유지하는 게 핵심이에요.':'충분히 하고 계세요. 이대로 유지해요.')):'이번 주도 같은 목표로 해보거나 조금 낮춰도 좋아요.'}</p>
 ${next>g?`<button data-r="${next}">${next}${u}으로 올리기</button>`:''}<button class="ghost" data-r="${g}">유지하기</button>${!ok&&low<g?`<button class="ghost" data-r="${low}">${low}${u}으로 낮추기</button>`:''}</div>`}

function greet(){const h=new Date().getHours();return h<5?['🌙','늦은 밤이에요','오늘은 푹 쉬고 내일 걸어요.']:h<11?['🌅','좋은 아침이에요','가볍게 몸을 깨워 볼까요?']:h<14?['☀️','점심 잘 챙기셨어요?','식후 산책도 좋아요.']:h<18?['🌤️','오후도 힘내요','잠깐 걸으면 기분이 좋아져요.']:['🌇','오늘 하루 수고했어요','저녁 산책 어때요?']}
function home(){const st=stats(),g=G(),td=ymd(new Date()),t=todayWorkout(),prefs=S.todayPrefs&&S.todayPrefs.date===td?S.todayPrefs:{},beg=S.level==='beginner',wd=beg?begDone():0,wp=beg?begPlanned():0;
 app.innerHTML=`<div class="card hero home-today"><div class="home-heading"><h2>오늘의 운동</h2><div class="time-choice"><label for="available">시간</label><select id="available"><option value="">계획대로</option><option value="10">10분</option><option value="20">20분</option><option value="30">30분</option><option value="45">45분</option><option value="60">60분</option></select></div></div>
 <div class="row" role="group" aria-label="오늘 몸 상태">${[['good','😀','괜찮아요'],['tired','😮‍💨','피곤해요'],['bad','🤒','쉬기']].map(([k,e,l])=>`<button class="mood${(S.cond[td]||'good')===k?' on':''}" data-c="${k}" aria-pressed="${(S.cond[td]||'good')===k}"><span aria-hidden="true">${e}</span>${l}</button>`).join('')}</div>
 <h3 class="today-title">${t.minutes?`${t.minutes}분 ${esc(t.activity)}`:'오늘은 회복을 먼저'}</h3>${t.minutes?`<p class="intensity">${t.activity==='가벼운 걷기'?'편안하게 대화할 수 있는 속도로':'말은 가능하고, 노래는 어려운 정도로'}</p>${beg?`<p class="small mut">코치 제안 · ${BEG.stageNames[S.prog.stage]} · 주 ${wp}회 중 이번 주 ${wd}회 완료</p>`:''}<button id="start" class="cta">${T.run||T.acc>0?'운동 이어하기':'운동 시작'}</button><details class="home-details"><summary>운동 방법 보기</summary>${guideHTML(t)}<p class="mut small">${esc(t.reason)}</p></details><button class="ghost compact-action" id="crs">${beg?'걷기 코스 보기':'걷기 코스 찾기'}</button>`:'<p class="note">가슴 통증·심한 호흡곤란은 즉시 응급 도움을 받으세요. 다른 증상도 의료진과 상의하세요.</p>'}</div>
 <div class="card home-week"><div class="home-heading"><h2>이번 주</h2><button class="ghost compact-action" id="man">운동 기록</button></div>${beg?`<p class="big">${wd}<small> / ${wp} 회</small></p><div class="bar"><i style="width:${Math.min(100,wd/Math.max(1,wp)*100)}%"></i></div><p class="small mut">${BEG.stageNames[S.prog.stage]} · 한 번 ${S.prog.minutes}분</p>`:`<p class="big">${st.m}<small> / ${g} ${U()}</small></p><div class="bar"><i style="width:${Math.min(100,st.m/g*100)}%"></i></div><p class="small mut">유산소 ${st.n}회 · 근력 ${st.sd}/2일</p>`}<details class="home-details"><summary>주간 계획 보기</summary>${planCard()}<p class="mut small">가벼운 활동도 기록에 남아요. 주간 목표와 오늘의 조정 계획은 따로 관리해요.</p></details></div>
 ${S.needBase&&isC()?'<div class="card note"><h2>평소 운동량 확인</h2><button id="baseSettings">설정 열기</button></div>':''}
 ${review()}
 <div class="home-links"><button id="ask" class="ghost">AI 코치</button><button id="how" class="ghost">운동 근거·안내</button></div>`;
 $('#available').value=prefs.minutes?String(prefs.minutes):'';
 $('#available').onchange=e=>{S.todayPrefs={date:td,minutes:e.target.value?+e.target.value:null};save();home()};
 app.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{S.cond[td]=b.dataset.c;if(b.dataset.c==='bad'&&T.run){T.acc=el();T.run=false;clearInterval(T.iv)}save();home()});
 if($('#start'))$('#start').onclick=()=>startWorkout(t);
 if($('#crs'))$('#crs').onclick=()=>{if(beg){begCourse(t);return}CR.target={min:t.minutes,km:r1(t.minutes/(S.pace||10)),pace:S.pace||10,activity:t.activity};go('course')};
 $('#ask').onclick=()=>go('coach');$('#how').onclick=()=>go('info');$('#man').onclick=manual;
 if($('#baseSettings'))$('#baseSettings').onclick=()=>go('settings');bindPlan();
 app.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{setGoal(+b.dataset.r);S.reviewed[prevWk()]=1;save();applyTheme();home()});
 app.querySelectorAll('[data-up]').forEach(b=>b.onclick=()=>{begUpgrade(b.dataset.up);S.reviewed[prevWk()]=1;save();home()});
}

function rpeUI(v=5){return`<label>얼마나 힘들었나요? <span id="rv"></span></label><input id="rpe" type="range" min="0" max="10" value="${v}"><div class="row mut" style="font-size:15px"><span>0 전혀</span><span style="text-align:center">5–6 중강도</span><span style="text-align:right">10 최대</span></div>`}
function bindRpe(){const f=()=>{const r=+$('#rpe').value;$('#rv').textContent=`${r} · ${r>=7?'고강도':r>=5?'✅ 중강도':'가벼움'}`};$('#rpe').oninput=f;f()}
function saveSess(act,min,rpe,date=new Date(),effortMin=min){if(!ACTS.includes(act)||!Number.isFinite(min)||min<=0||min>600||!Number.isFinite(rpe)||rpe<0||rpe>10||!Number.isFinite(date.getTime()))throw new Error('기록 값을 확인해 주세요');S.sessions.push({id:Date.now(),date:date.toISOString(),act,min:Math.round(min),rpe,effortMin:Math.min(Math.round(min),Math.max(0,Math.round(effortMin)))});save()}

let T={act:'빠르게 걷기',run:false,acc:0,t0:0,iv:null,next:600};
function el(){return T.acc+(T.run?Date.now()-T.t0:0)}
function timer(){const sec=Math.floor(el()/1000);if(T.plan){app.innerHTML=`<div class="card"><p class="tag">오늘 선택한 운동</p><h2>${esc(T.plan.activity)} · 총 ${T.plan.minutes}분</h2><div id="stage" role="status"></div><div class="time" id="tm">${fmt(sec)}</div><div class="row"><button id="ss">${T.run?'일시정지':'계속'}</button><button class="danger" id="st">끝내기</button></div><button class="ghost" id="ck">강도 확인 방법</button></div><div class="card">${guideHTML(T.plan)}</div>`;$('#ss').onclick=()=>{if(T.run){T.acc=el();T.run=false;clearInterval(T.iv)}else{if(S.cond[ymd(new Date())]==='bad'){go('home');return}T.t0=Date.now();T.run=true;T.iv=setInterval(tick,1000)}timer()};$('#st').onclick=finish;$('#ck').onclick=()=>go('check');renderStage();return}
 app.innerHTML=`<div class="card"><h2>운동 종류</h2><div class="row" style="flex-wrap:wrap">${ACTS.map(a=>`<button class="${a===T.act?'':'ghost'}" style="flex:1 1 45%" data-a="${a}">${a}</button>`).join('')}</div></div>
 <div class="card"><div class="time" id="tm">${fmt(sec)}</div><div class="row"><button id="ss">${T.run?'일시정지':sec?'계속':'시작'}</button>${sec?'<button class="danger" id="st">끝내기</button>':''}</div>
 <button class="ghost" id="ck">💬 강도 확인 도구</button><p class="mut">10분마다 강도 확인을 물어봐요. 말은 할 수 있지만 노래는 어려운 정도가 중강도예요.</p></div>`;
 app.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{T.act=b.dataset.a;timer()});
 $('#ss').onclick=()=>{if(T.run){T.acc=el();T.run=false;clearInterval(T.iv)}else{const t=todayWorkout();if(!t.minutes){go('home');return}startWorkout({...t,activity:T.act});return}timer()};
 if($('#st'))$('#st').onclick=finish;$('#ck').onclick=()=>go('check')}
function renderStage(){const out=$('#stage');if(!out||!T.plan)return;const elapsed=el()/60000,steps=Plan.guide(T.plan);let end=0;const stage=steps.find(s=>{end+=s.minutes;return elapsed<end});out.textContent=stage?stage.name+' · '+stage.how:'계획한 시간을 채웠어요. 몸 상태를 확인하고 운동을 마무리해 주세요.'}
const fmt=s=>`${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;
function tick(){const s=Math.floor(el()/1000),t=$('#tm');if(t)t.textContent=fmt(s);renderStage();
 if(s>=T.next&&$('#modal').hidden&&T.act!=='근력운동'&&(!T.plan||T.plan.activity!=='가벼운 걷기')){T.next+=600;modal(`<h2>💬 강도 확인</h2><p>지금 <b>말은 할 수 있지만 노래는 어렵나요?</b></p><button id="a1">네, 딱 좋아요 (중강도)</button><button class="ghost" id="a2">너무 편해요 → 조금 빠르게</button><button class="ghost" id="a3">말하기도 힘들어요 → 천천히</button>${M[S.mode].safe?'<p class="mut">어지럽거나 가슴이 아프면 바로 멈추세요.</p>':''}`);['a1','a2','a3'].forEach(i=>$('#'+i).onclick=close)}}
function finish(){T.acc=el();T.run=false;clearInterval(T.iv);const min=T.acc/60000,steps=T.plan?Plan.guide(T.plan):[],suggested=steps.length?Math.max(0,Math.min(min-steps[0].minutes,steps.find(s=>s.name==='본 운동').minutes)):min;
 modal(`<h2>운동 저장</h2><p>${T.act} · <b>${Math.max(1,Math.round(min))}분</b></p>${rpeUI(T.plan&&T.plan.activity==='가벼운 걷기'?3:5)}<label for="effortMin">그중 중강도 이상으로 움직인 시간 (분)</label><input id="effortMin" type="number" min="0" max="${Math.max(1,Math.round(min))}" value="${Math.max(0,Math.round(suggested))}"><p class="mut small">준비·마무리와 쉰 시간은 빼고 실제 시간을 확인해 주세요. 가벼운 강도는 주간 목표에 합산하지 않아요.</p><button id="sv">저장</button><button class="ghost" id="dc">저장하지 않기</button>`);bindRpe();
 const reset=()=>{T={act:T.act,run:false,acc:0,t0:0,iv:null,next:600};close();};
 $('#sv').onclick=()=>{const ef=Plan.number($('#effortMin').value,0,Math.max(1,Math.round(min)),null);if(ef===null)return alert('실제 운동 시간을 확인해 주세요');saveSess(T.act,Math.max(1,min),+$('#rpe').value,new Date(),ef);reset();go('home')};$('#dc').onclick=()=>{if(confirm('기록을 버릴까요?')){reset();timer()}}}
function manual(){const today=ymd(new Date());
 modal(`<h2>직접 기록</h2><label>종류</label><select id="ma">${ACTS.map(a=>`<option>${a}</option>`).join('')}</select><label>시간 (분)</label><input id="mm" type="number" value="20"><label>날짜</label><input id="md" type="date" value="${today}" max="${today}">${rpeUI()}<button id="sv">저장</button><button class="ghost" id="cx">취소</button>`);bindRpe();
 $('#sv').onclick=()=>{const m=+$('#mm').value;if(!(m>0&&m<600))return alert('시간을 확인해 주세요');const v=$('#md').value,date=new Date(v+'T12:00');if(!/^\d{4}-\d{2}-\d{2}$/.test(v)||!Number.isFinite(date.getTime())||ymd(date)!==v||v>today)return alert('오늘까지의 올바른 날짜를 입력해 주세요');saveSess($('#ma').value,m,+$('#rpe').value,date);close();go('home')};$('#cx').onclick=close}

function check(){const[a,b,lab]=hrz();
 app.innerHTML=`<div class="card"><h2>1. 말하기 테스트</h2><p>운동 중에 말해 보세요.</p><button class="ghost" data-t="l">노래도 부를 수 있다</button><button class="ghost" data-t="m">말은 되지만 노래는 어렵다</button><button class="ghost" data-t="v">몇 마디 이상 말하기 어렵다</button><p id="tr" class="big" style="font-size:22px"></p></div>
 <div class="card"><h2>2. 힘든 정도 (0–10)</h2>${rpeUI()}<p class="mut">중강도 = 5–6 (보그 척도 12–14)</p></div>
 <div class="card"><h2>3. 심박수 (선택)</h2><p>나의 중강도 범위: <b>${a}–${b}회/분</b><br><span class="mut">${lab}, 나이 ${S.age}세 기준. 일부 약(베타차단제 등)은 심박수를 낮춰요.</span></p><label>지금 심박수</label><input id="hr" type="number" inputmode="numeric" placeholder="예: 110"><p id="hrr" class="big" style="font-size:22px"></p></div>`;
 bindRpe();const R={l:'가벼움 — 조금 더 빠르게!',m:'✅ 중강도예요. 딱 좋아요!',v:'고강도 — 숨이 차면 속도를 줄이세요'};
 app.querySelectorAll('[data-t]').forEach(x=>x.onclick=()=>{$('#tr').textContent=R[x.dataset.t]});
 $('#hr').oninput=e=>{const h=+e.target.value;$('#hrr').textContent=!h?'':h<a?'중강도보다 낮아요':h>b?'중강도보다 높아요':'✅ 중강도 범위예요'}}

function history(){const ss=[...S.sessions].sort((x,y)=>y.date.localeCompare(x.date));const L={vig:'고강도 ×2',mod:'중강도',light:'가벼움'};
 app.innerHTML=`<div class="card"><h2>운동 기록</h2>${ss.length?ss.map(s=>`<div class="li"><div><b>${esc(s.act)} ${s.min}분</b><br><span class="mut">${ymd(new Date(s.date)).slice(5).replace('-','/')} · 강도 ${s.rpe} ${L[lvl(s.rpe)]} · 인정 ${isC()?metH(s)+' MET-시간':credit(s)+'분'}</span></div><button class="ghost" data-d="${s.id}">삭제</button></div>`).join(''):'<p class="mut">아직 기록이 없어요.</p>'}</div><button class="ghost" id="man">직접 기록 추가</button>`;
 $('#man').onclick=manual;app.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{if(confirm('이 기록을 지울까요?')){S.sessions=S.sessions.filter(s=>s.id!=b.dataset.d);save();history()}})}

const DS='<p class="tag">📐 권고를 바탕으로 앱에서 정한 값</p>';
const REF={
 who:`<div class="card"><h2>WHO 신체활동 지침 (2020)</h2><p>모든 성인(65세 이상 포함)은 <b>주 150–300분 중강도</b> 또는 <b>75–150분 고강도</b> 유산소 활동(또는 그 조합)과 <b>주 2일 이상 근력운동</b>을 권장합니다. 앉아 있는 시간을 줄이고, 조금이라도 하는 것이 안 하는 것보다 낫습니다. 65세 이상은 균형·근력을 포함한 복합 운동을 주 3일 이상 권장합니다.</p><p class="cite">Bull FC, Al-Ansari SS, Biddle S, et al. World Health Organization 2020 guidelines on physical activity and sedentary behaviour. <i>Br J Sports Med</i>. 2020;54(24):1451–1462. doi:10.1136/bjsports-2020-102955</p></div>`,
 patel:`<div class="card"><h2>ACSM 원탁회의: 신체활동과 암 예방 (2019)</h2><p>신체활동은 <b>유방암, 대장암(결장), 자궁내막암, 신장암, 방광암, 식도암, 위암</b> 예방에 도움이 된다고 정리했습니다. 앉아 있는 시간을 줄이면 자궁내막암·대장암·폐암 위험이 낮아질 수 있습니다. 반대로 야외 활동이 많으면 흑색종 위험이 높아질 수 있어 자외선 차단이 필요합니다.</p><p class="cite">Patel AV, Friedenreich CM, Moore SC, et al. American College of Sports Medicine Roundtable Report on Physical Activity, Sedentary Behavior, and Cancer Prevention and Control. <i>Med Sci Sports Exerc</i>. 2019;51(11):2391–2402. doi:10.1249/MSS.0000000000002117</p></div>`,
 wcrf:`<div class="card"><h2>WCRF/AICR 대장암 보고서 (2018)</h2><p>전 세계 연구를 체계적으로 검토한 결과, 신체활동(직업·가사·이동·여가 모든 종류와 강도)이 <b>결장암 위험을 낮춘다는 근거는 ‘확실(convincing)’</b> 수준이라고 결론 내렸습니다. 직장암에 대해서는 결론을 내리지 않았고, 용량-반응 관계는 정하지 못했습니다.</p><p class="cite">World Cancer Research Fund/American Institute for Cancer Research. <i>Diet, nutrition, physical activity and colorectal cancer</i>. Continuous Update Project Expert Report 2018. dietandcancerreport.org</p></div>`,
 campbell:`<div class="card"><h2>ACSM 암 생존자 운동 지침 (2019)</h2><p>국제 원탁회의 합의: 운동은 대체로 안전하며 모든 생존자는 <b>“움직이지 않는 것을 피하라”</b>. 대부분의 결과에 대해 <b>중강도 유산소 운동 주 3회, 회당 30분</b>을 <b>8–12주 이상</b> 하고, <b>주 2회 근력운동</b>(큰 근육군, 2세트 × 8–15회, 1RM의 약 60%)을 더하면 <b>피로, 불안, 우울, 신체 기능, 건강 관련 삶의 질</b>이 좋아집니다. 말초신경병증·인지 기능에 대한 효과는 아직 불확실합니다.</p><p class="cite">Campbell KL, Winters-Stone KM, Wiskemann J, et al. Exercise Guidelines for Cancer Survivors: Consensus Statement from International Multidisciplinary Roundtable. <i>Med Sci Sports Exerc</i>. 2019;51(11):2375–2390. doi:10.1249/MSS.0000000000002116</p></div>`,
 challenge:`<div class="card"><h2>CHALLENGE 시험 (NEJM 2025)</h2><p>절제 후 보조항암화학요법을 마친 <b>대장암(결장암) 환자 889명</b>(55개 기관)을 3년간 구조화된 운동 프로그램군과 건강교육 자료군으로 무작위 배정했습니다.</p><ul><li>목표: 첫 6개월 안에 여가 유산소 운동을 <b>평소보다 주 10 MET-시간 이상</b> 늘리고, 이후 2.5년간 유지하거나 더 늘리기. 빠르게 걷기 같은 중강도 이상 유산소 운동 위주(빠르게 걷기 약 4 MET)이고, 운동 종류·횟수·시간은 본인이 선택.</li><li>주 10 MET-시간 ≈ <b>빠르게 걷기 45–60분 × 주 3–4회</b>, 또는 조깅 25–30분 × 주 3–4회.</li><li>지원: 첫 6개월은 2주마다 행동 지원 상담 12회 + 감독 운동 12회(의무) + 격주 감독 운동 12회(권장), 다음 6개월은 2주마다 상담, 마지막 2년은 매달 상담.</li><li>결과(추적 중앙값 7.9년): 무병생존 <b>HR 0.72</b> (95% CI 0.55–0.94, P=0.02), 5년 무병생존 80.3% vs 73.9%. 전체 생존 HR 0.63 (95% CI 0.43–0.94), 8년 생존 90.3% vs 83.2%.</li><li>근골격계 이상반응은 운동군에서 더 많았습니다(18.5% vs 11.5%).</li></ul><p class="cite">Courneya KS, Vardy JL, O’Callaghan CJ, et al. Structured Exercise after Adjuvant Chemotherapy for Colon Cancer. <i>N Engl J Med</i>. 2025;393(1):13–25. doi:10.1056/NEJMoa2502760 (ClinicalTrials.gov NCT00819208)</p></div>`};
const DESIGN={
 prevent:`<div class="card">${DS}<ul><li>목표 선택지 150 / 225 / 300분 (WHO 범위 안에서)</li><li>목표를 달성하면 다음 주 +30분 제안, 300분까지</li><li>오늘의 추천: 계획과 가능한 시간 안에서 총 5–60분. 준비·마무리를 포함하며, 피곤한 날은 10분 이내로 조정</li><li>자각 운동강도 5–6 = 중강도, 7 이상 = 고강도(2배로 인정, WHO의 중강도·고강도 환산 방식)</li></ul></div>`,
 crc:`<div class="card">${DS}<ul><li>평소 운동량은 입력한 주간 중강도 분 × 4 MET로 추정</li><li>주간 목표 = 평소 MET-시간 + 추가 목표(+10). 평소 하던 운동도 포함해 이번 주 중강도 이상 운동을 모두 기록하면 돼요</li><li>활동별 MET 값: 걷기 3, 빠르게 걷기 4, 조깅 7, 자전거·수영 6, 기타 4 (근력운동은 MET-시간에서 제외; 시험이 유산소 운동 목표였기 때문)</li><li>‘천천히’ 시작: +5에서 시작해 달성 시 매주 +2.5, +10까지</li><li>오늘의 추천: 이번 주 실천 계획과 가능한 시간을 함께 고려. 하루 최대 60분이며 부족분을 몰아서 채우지 않음</li><li>오늘 컨디션 ‘피곤’ = 최대 10분 가볍게, ‘안 좋음’ = 휴식 (Campbell 2019의 ‘움직이지 않는 것은 피하되 상태에 맞게 조정’ 권고를 반영)</li><li>준비·본 운동·마무리 순서와 체감 강도를 표시하며 실제 중강도 시간을 따로 기록</li><li>예전 생존자 모드에서 넘어온 경우 평소 운동량을 묻고 +5부터 시작</li><li>시험의 감독 운동·상담은 앱이 대신할 수 없어요</li></ul></div>`};
const COURSE_HELP=`<div class="card"><h2>지도와 걷기 코스 안내</h2><p>네이버 지도를 먼저 사용하고 연결하지 못하면 기본 지도(OpenStreetMap)로 전환해요. 지도 안에서는 지도를 움직이고, 바깥 여백에서는 화면을 위아래로 스크롤할 수 있어요.</p><p>선택한 지점은 지도에 표시돼요. 코스를 만들면 출발·귀환 좌표가 OSRM으로, 연결 실패 시 백업 서비스 OpenRouteService(HeiGIT)로 전송돼요. 지도 화면의 위치·확대 영역은 네이버 지도(백업: OpenStreetMap)에 전송돼요. 차도·공사 구간은 현장에서 확인하세요.</p><p>저장한 코스는 이 기기에 보관되고, 불러올 때 경로 서버에 다시 요청하지 않아요. 지도 배경을 불러오려면 인터넷 연결이 필요할 수 있어요.</p></div>`;
function info(){const m=S.mode;
 app.innerHTML=`<div class="card hero"><h2>어떤 운동을, 얼마나, 어떻게</h2><p>대장암 예방과 치료 후 생존율 향상이라는 목적을 일상의 운동 실천으로 연결해요.</p><ul><li><b>어떤 운동:</b> 걷기 같은 유산소 활동과 근력운동을 나누어 관리해요.</li><li><b>얼마나:</b> 주간 목표를 정하고 오늘 가능한 시간으로 나눠요.</li><li><b>어떻게:</b> 준비·본 운동·마무리 순서와 말하기 테스트로 강도를 확인해요.</li></ul><p class="mut small">앱의 시간 배분과 속도 추정은 실천을 돕기 위한 제안이에요.</p></div>${COURSE_HELP}${M[m].safe?SAFE:''}<div class="card"><h2>${M[m].icon} ${M[m].name} 모드의 근거</h2><p class="mut">${M[m].desc}</p></div>
 ${m==='prevent'?REF.who+REF.wcrf+REF.patel:REF.challenge+REF.campbell}${DESIGN[m]}
 ${m==='crc'?'<div class="card"><h2>직장암 수술 후 배변 증상(LARS)이 있다면</h2><p>골반저근 훈련을 포함한 전문 재활에서 증상 개선 근거가 있어요. 수축뿐 아니라 이완·협응과 감각 훈련이 포함되며, 걷기와는 다른 운동이에요. [1]</p><p>신체활동 코칭으로 LARS 증상이 개선된 예비연구도 있지만 대조군이 없어 효과를 확정할 단계는 아니에요. [2]</p><p>담당 의료진·골반저 재활 전문가에게 평가와 올바른 수행 방법을 배워 주세요. 이 앱에는 아직 개인별 LARS 재활 프로그램이 구현되어 있지 않아요.</p><p class="cite">[1] <a href="https://pubmed.ncbi.nlm.nih.gov/35894434/" target="_blank" rel="noopener noreferrer">Asnong 등, 2022</a> · [2] <a href="https://pubmed.ncbi.nlm.nih.gov/39714033/" target="_blank" rel="noopener noreferrer">Nehemiah 등, 2025</a></p></div>':''}
 <div class="card"><h2>내 정보는 어떻게 쓰이나요?</h2><p>운동 기록과 설정은 이 브라우저에 저장돼요. AI 질문 시 질문·몸 상태·이번 주 진행량·최근 운동 최대 5건이 Cloudflare Workers AI로 전송돼요. 코스 생성 시 좌표가 외부 지도·경로 서비스에 전송돼요.</p><p class="mut">이 앱은 진료를 대신하지 않아요. 의료진이 정한 운동 범위가 있다면 그 지침을 우선하세요.</p></div>`}

function settings(){app.innerHTML=`<div class="card"><h2>설정 <small class="mut" style="font-size:14px;font-weight:400">앱 버전 ${window.APPV||"?"}</small></h2><label>화면</label><select id="th"><option value="auto">시스템 따라가기</option><option value="light">밝게</option><option value="dark">어둡게</option></select>
 <label>모드</label><select id="mo">${Object.entries(M).map(([k,m])=>`<option value="${k}">${m.name}</option>`).join('')}</select>
 <label>주간 목표 (MET-시간, 대장암 모드)</label><input id="gx" type="number" step="0.5" value="${S.goalMet}"><label>평소 운동량 (MET-시간/주, 대장암 모드)</label><input id="bx" type="number" step="0.5" value="${S.baseMet}">
 <label>운동 수준</label><select id="lv"><option value="beginner">초급 · 코치가 운동과 걷기 코스를 정해요</option><option value="intermediate">중급 · 직접 코스를 짜요</option></select>
 <label class="return-choice"><input id="cfh" type="checkbox">초급 걷기 코스를 현재 위치 기준으로 만들기</label><p class="small mut">기본 출발지: ${validPoint(S.homeStart)?'저장됨 (현재 위치를 쓰지 않을 때 사용)':'아직 없음'}</p><button class="ghost" id="hs">출발지를 지도에서 정하기</button>
 <label>나이</label><input id="ag" type="number" value="${S.age}"><label>안정 시 심박수 (선택)</label><input id="rs" type="number" value="${esc(S.rest)}">
 <label>주간 목표 (분)</label><input id="gm" type="number" value="${S.goalMin}"><label>주간 횟수 (회)</label><input id="gs" type="number" value="${S.goalSess}"><label>나의 빠르게 걷기 속도 (분/km)</label><input id="pc" type="number" step="0.5" value="${S.pace||10}"><button id="sv">저장</button></div>
 <div class="card" style="border:2px solid var(--pri);background:var(--pri-light)">
  <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
    <div>
      <b style="color:var(--pri);font-size:16px;display:block">📱 최신 버전 업데이트</b>
      <p class="mut small" style="margin:2px 0 0">현재 버전: ${window.APPV||'?'}</p>
    </div>
    <button id="btnForceUpdate" style="width:auto;min-height:42px;font-size:14px;padding:6px 16px;margin:0">지금 갱신</button>
  </div>
</div><div class="card"><button class="ghost" id="ex">기록·저장 코스 내보내기 (JSON)</button><button class="danger" id="rz">모든 데이터 지우기</button></div>`;
 $('#th').value=S.theme;$('#mo').value=S.mode;$('#lv').value=S.level;$('#cfh').checked=S.courseFromHere===true;
 if($('#btnForceUpdate'))$('#btnForceUpdate').onclick=async()=>{
  if('caches' in window){
    const keys=await caches.keys();
    await Promise.all(keys.map(k=>caches.delete(k)));
  }
  if('serviceWorker' in navigator){
    const regs=await navigator.serviceWorker.getRegistrations();
    for(const r of regs) await r.unregister();
  }
  location.href = location.origin + '/?v=' + Date.now();
};
$('#hs').onclick=()=>{CR.setHome=true;CR.target=CR.target||defTarget();go('course')};
 $('#sv').onclick=()=>{const age=Plan.number($('#ag').value,18,100,null),rest=$('#rs').value,gm=Plan.number($('#gm').value,10,600,null),gs=Plan.number($('#gs').value,1,7,null),gx=Plan.number($('#gx').value,1,30,null),bx=Plan.number($('#bx').value,0,120,null),pace=Plan.number($('#pc').value,5,20,null);
 if(!Number.isInteger(age)||(rest!==''&&Plan.number(rest,30,120,null)===null)||gm===null||!Number.isInteger(gs)||gx===null||bx===null||pace===null)return alert('입력 범위를 확인해 주세요: 나이 18–100, 심박수 30–120, 목표 10–600분, 1–7회, 추가 1–30 MET-시간, 평소 0–120 MET-시간, 속도 5–20분/km');
 Object.assign(S,{theme:$('#th').value,mode:$('#mo').value,level:$('#lv').value,courseFromHere:$('#cfh').checked,age,rest,goalMin:gm,goalSess:gs,goalMet:gx,baseMet:bx,baseSet:true,needBase:false,pace});S.planDays=null;S.weekPlan=null;CO=null;save();applyTheme();alert('저장했어요')};
 $('#ex').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S,null,2)],{type:'application/json'}));a.download='colonrun-'+ymd(new Date())+'.json';a.click()};
 $('#rz').onclick=()=>{if(confirm('모든 기록·저장 코스·설정을 지울까요? 되돌릴 수 없어요.')){localStorage.removeItem(K);location.reload()}}}

// ===== 주간 계획 (design: 주간 목표를 고른 요일에 똑같이 나눔) =====
const DN=['월','화','수','목','금','토','일'];
const DEFD={1:[2],2:[1,4],3:[0,2,4],4:[0,2,4,6],5:[0,1,2,3,4],6:[0,1,2,3,4,5],7:[0,1,2,3,4,5,6]};
const weekMin=()=>isC()?Math.round(G()/4*60/5)*5:S.goalMin; // crc: MET-시간 → 빠르게 걷기(4 MET) 분
function planDays(){let d=S.weekPlan&&S.weekPlan.week===wk()?S.weekPlan.days:S.planDays;if(!Array.isArray(d)||!d.length){const n=Math.min(7,Math.max(1,S.goalSess||3));d=DEFD[n]}const valid=[...new Set(d.filter(x=>Number.isInteger(x)&&x>=0&&x<7))].sort();return valid.length?valid:[0,2,4]}
function sessMin(){const p=S.weekPlan&&S.weekPlan.week===wk()?Plan.weeklyPlan(S.weekPlan):null;return p?p.minutes:Math.min(60,Math.ceil((weekMin()/planDays().length+6)/5)*5)}
function dayDone(i){const d=new Date(wk()+'T00:00');d.setDate(d.getDate()+i);const k=ymd(d);return S.sessions.filter(s=>ymd(new Date(s.date))===k&&s.rpe>=5&&s.act!=='근력운동').reduce((a,s)=>a+s.min,0)}
function planCard(){const pd=planDays(),sm=sessMin(),ti=(new Date().getDay()+6)%7,pace=S.pace||10,core=Plan.guide({activity:'빠르게 걷기',minutes:sm}).find(x=>x.name==='본 운동').minutes;
 return`<div class="card"><h2>📅 이번 주 계획</h2><p>이번 주 실천 계획: <b>${pd.length}일 × ${sm}분</b> 빠르게 걷기 (준비·마무리 포함)${isC()?` <span class="mut">(${G()} MET-시간 환산)</span>`:''}</p>
 <p class="mut small">본 운동은 주 ${core*pd.length}분 예상이에요. 주간 목표 ${G()} ${U()}와 차이가 있어도 무리하게 몰아서 채우지 않아요.</p><div class="plan">${DN.map((n,i)=>{const on=pd.includes(i),dm=dayDone(i),ok=on?dm>=sm*0.8:dm>0;return`<button class="pd${on?' on':''}${i===ti?' today':''}" data-pd="${i}" aria-label="${n}요일"><b>${n}</b><span>${ok?'✅':on?sm+'분':'·'}</span></button>`}).join('')}</div>
 <p class="mut" style="font-size:15px">요일을 눌러 운동하는 날을 바꿀 수 있어요. 오늘은 ${pd.includes(ti)?`<b>${sm}분 · 약 ${r1(sm/pace)}km</b> (${pace}분/km)`:'계획에 없는 날이에요'}</p></div>`}
function bindPlan(){app.querySelectorAll('[data-pd]').forEach(b=>b.onclick=()=>{const i=+b.dataset.pd;let d=planDays();d=d.includes(i)?d.filter(x=>x!==i):[...d,i];if(!d.length)return;if(S.weekPlan&&S.weekPlan.week===wk())S.weekPlan.days=d;S.planDays=d;S.goalSess=d.length;save();home()})}

// ===== 지도 코스 (NAVER 우선, Leaflet + OSM 백업; OSRM / ORS 도보 경로) =====
const CR={target:null,map:null,start:null,end:null,separate:false,picking:'start',layer:null,points:null,seed:0,locating:0,showToilets:false,showStores:false,poiLayer:null,tab:'auto',selectedPresetId:null,freeTracking:false,freeWatchId:null,freePoints:[],freeDist:0,freeStartT:0,freeLastPos:null};
let SEOUL_COURSES=[], SEOUL_AMENITIES={toilets:[],stores:[]};
fetch('/seoul_courses.json').then(r=>r.json()).then(j=>{SEOUL_COURSES=j}).catch(()=>{});
fetch('/seoul_amenities.json').then(r=>r.json()).then(j=>{SEOUL_AMENITIES=j}).catch(()=>{});
window.addEventListener('colon-map-auth-failure',()=>{if(CR.provider!=='naver'||!$('#map'))return;const view=CR.view;CR.provider='switching';invalidateCourse();$('#mapProvider').textContent='기본 지도로 전환하는 중…';CourseMaps.fallback().then(()=>{if(view===CR.view&&$('#map'))course()}).catch(()=>{if(view===CR.view&&$('#map')){$('#mapProvider').textContent='지도를 불러오지 못했어요.';$('#cs').textContent='인터넷 연결을 확인하고 코스 화면을 다시 열어 주세요.';$('#cloc').disabled=true;$('#cfrom').disabled=true;$('#cto').disabled=true;$('#cgo').disabled=true}})});
window.addEventListener('resize',()=>{if(CR.map&&$('#map'))CR.map.invalidateSize()});
function defTarget(){const pace=S.pace||10,t=todayWorkout();return{min:t.minutes,km:r1(t.minutes/pace),pace,activity:t.activity}}
function course(){if(!todayWorkout().minutes){go('home');return}const auto=CR.autoBeg===true;CR.autoBeg=false;const t=CR.target||(CR.target=defTarget());CR.last=null;CR.cands=[];CR.err=true;CR.picking=CR.start?null:'start';drawing++;CR.locating++;if(CR.map){try{CR.map.remove()}catch{}}CR.map=null;CR.layer=null;CR.points=null;CR.poiLayer=null;
 app.innerHTML=`<div class="course-screen">
  <div class="course-toolbar">
   <h2>걷기 코스</h2>
   <details id="savedCourseMenu" class="course-menu"><summary>저장한 코스</summary><div class="course-popover saved-courses"><div id="savedCourseList"></div><p id="courseNotice" class="small mut" role="status">위치를 포함해 이 기기에만 최대 10개 저장해요.</p><button class="ghost" id="savedCourseClose">닫기</button></div></details>
  </div>
  <div class="course-tabs" role="tablist">
   <button class="tab-btn ${CR.tab==='auto'?'on':''}" id="tabAuto">내 주변 코스</button>
   <button class="tab-btn ${CR.tab==='preset'?'on':''}" id="tabPreset">🌟 서울 대표 명소</button>
   <button class="tab-btn ${CR.tab==='free'?'on':''}" id="tabFree">자유 산책</button>
  </div>
  <div id="tabContentAuto" ${CR.tab==='auto'?'':'hidden'}>
   <div class="course-controls">
    <div class="row point-buttons">
     <button class="ghost" id="cloc" disabled>현재 위치</button>
     <button class="ghost" id="cfrom" disabled>출발점선택(반환점 동일)</button>
     <button class="ghost" id="cto" disabled>반환점 선택</button>
    </div>
    <div class="course-options"><label class="return-choice" style="display:none"><input id="cdifferent" type="checkbox" ${CR.separate?'checked':''}>다른 곳에서 마치기</label><details id="distanceMenu" class="course-menu"><summary><span id="ci">${t.km}km · ${t.min}분</span> 조정</summary><div class="course-popover"><div class="row"><label>거리 (km)<input id="ckm" type="number" step="0.1" min="0.3" max="12" value="${t.km}"></label><label>시간 (분)<input id="cmin" type="number" min="5" max="60" value="${t.min}"></label></div><button class="ghost" id="distanceClose">적용</button></div></details></div>
    <p id="pointHint" role="status">현재 위치 또는 지도를 눌러 출발점을 정하세요.</p><p id="pointStatus" class="visually-hidden"></p>
   </div>
  </div>
  <div id="tabContentPreset" ${CR.tab==='preset'?'':'hidden'}>
   <div class="preset-list">
    ${(SEOUL_COURSES.length?SEOUL_COURSES:[
      {id:'seoul-yeouido',name:'여의도 한강공원 물빛광장 순환',desc:'시원한 한강 바람과 너른들판을 도는 대표 보행로',km:3.67,minutes:37},
      {id:'seoul-banpo',name:'반포 한강공원 서래섬 둘레길',desc:'달빛광장과 버드나무 서래섬을 한 바퀴 도는 평지 산책로',km:1.74,minutes:18},
      {id:'seoul-forest',name:'서울숲 바람의 언덕 & 거울연못',desc:'숲길과 연못, 메타세쿼이아 산책길이 어우러진 도심 힐링 코스',km:2.01,minutes:20},
      {id:'seoul-olympic',name:'올림픽공원 몽촌토성 산책로',desc:'잔디 언덕과 흙길, 88호수를 감상하며 걷는 중강도 코스',km:2.67,minutes:27},
      {id:'seoul-cheonggye',name:'청계천 물길 산책로 (청계광장~동대문)',desc:'차도와 분리된 물길 옆 쾌적한 보행 전용 산책로',km:3.23,minutes:32}
    ]).map(c=>`<div class="preset-card ${(CR.selectedPresetId===c.id)?'selected':''}" data-preset="${c.id}"><div class="preset-head"><b>${esc(c.name)}</b><span class="badge">${c.km}km · 약 ${c.minutes}분</span></div><p>${esc(c.desc)}</p>${c.tags&&c.tags.length?'<div class="preset-tags">'+c.tags.map(t=>'<span class="preset-tag">'+esc(t)+'</span>').join('')+'</div>':''}</div>`).join('')}
   </div>
  </div>
  <div id="tabContentFree" ${CR.tab==='free'?'':'hidden'}>
   <div class="card" style="margin:4px 0 8px;padding:12px">
    <div class="free-stats">
     <div class="free-stat-item"><span>걸은 시간</span><b id="freeTime">00:00</b></div>
     <div class="free-stat-item"><span>이동 거리</span><b id="freeDist">0.00 km</b></div>
     <div class="free-stat-item"><span>평균 속도</span><b id="freeSpeed">0.0 km/h</b></div>
    </div>
    <div style="text-align:center"><span id="freeIntensity" class="intensity-pill light">산책 대기 중</span></div>
    <button id="btnFreeToggle" class="cta" style="min-height:50px;font-size:18px">${CR.freeTracking?'산책 종료 및 저장':'코스 없이 바로 산책 시작'}</button>
   </div>
  </div>
  <section class="map-frame" aria-labelledby="mapTitle">
   <div class="map-frame-head">
    <h2 id="mapTitle">지도 창</h2>
    <div class="poi-toggles">
     <button class="poi-btn ${CR.showToilets?'on':''}" id="toggleToilet">🚻 화장실</button>
     <button class="poi-btn ${CR.showStores?'on':''}" id="toggleStore">🏪 편의점</button>
    </div>
   </div>
   <div id="map" class="map" aria-label="지도"></div>
   <div class="map-frame-foot"><span id="mapScrollHint">↕ 바깥 여백에서 스크롤</span><span id="mapProvider" role="status">지도 연결 중…</span></div>
  </section>
  <div class="course-results" id="courseResultsSec" ${CR.tab==='free'?'hidden':''}>
   ${CR.setHome?'<button id="chome" disabled>이 곳을 기본 출발지로 저장</button>':''}
   <div class="row course-build" ${CR.tab==='preset'?'style="display:none"':''}><button id="cgo" disabled>코스 만들기</button><button class="ghost" id="crg" hidden>다시 만들기</button></div>
   <div id="cch" class="chips"></div>
   <p id="cs" role="status">지도를 불러오는 중…</p>
   <div class="row course-start"><button id="cst" disabled>코스 선택 후 시작</button><button id="csave" class="ghost" hidden>저장</button></div>
   <p id="routeSource" class="mut small" hidden></p>
  </div>
 </div>`;
 const vw=CR.view=(CR.view||0)+1,active=()=>vw===CR.view&&!!$('#pointHint');renderSavedCourses();$('#csave').onclick=()=>saveCourseDialog();$('#savedCourseClose').onclick=()=>$('#savedCourseMenu').open=false;$('#distanceClose').onclick=()=>$('#distanceMenu').open=false;$('#savedCourseMenu').ontoggle=e=>{if(e.currentTarget.open&&$('#distanceMenu'))$('#distanceMenu').open=false};$('#distanceMenu').ontoggle=e=>{if(e.currentTarget.open&&$('#savedCourseMenu'))$('#savedCourseMenu').open=false};
 $('#tabAuto').onclick=()=>{CR.tab='auto';course()};
 $('#tabPreset').onclick=()=>{CR.tab='preset';course()};
 $('#tabFree').onclick=()=>{CR.tab='free';course()};
 $('#toggleToilet').onclick=()=>{CR.showToilets=!CR.showToilets;$('#toggleToilet').classList.toggle('on',CR.showToilets);renderPois()};
 $('#toggleStore').onclick=()=>{CR.showStores=!CR.showStores;$('#toggleStore').classList.toggle('on',CR.showStores);renderPois()};
 app.querySelectorAll('[data-preset]').forEach(b=>{b.onclick=()=>{
  const pid=b.dataset.preset;
  const isAlreadySelected = (CR.selectedPresetId === pid && b.classList.contains('selected'));
  const mapFrame = document.querySelector('.map-frame');
  const courseResults = document.querySelector('#courseResultsSec');

  if (isAlreadySelected) {
    CR.selectedPresetId = null;
    b.classList.remove('selected');
    const container = document.querySelector('.course-screen');
    if (container && mapFrame) {
      container.appendChild(mapFrame);
      if (courseResults) container.appendChild(courseResults);
    }
    return;
  }

  CR.selectedPresetId = pid;
  app.querySelectorAll('[data-preset]').forEach(x=>x.classList.toggle('selected', x.dataset.preset===pid));

  // 선택한 카드 바로 밑으로 지도 창과 코스 시작 영역 이동
  if (b.nextElementSibling) {
    b.parentNode.insertBefore(mapFrame, b.nextElementSibling);
    if (courseResults) b.parentNode.insertBefore(courseResults, mapFrame.nextElementSibling);
  } else {
    b.parentNode.appendChild(mapFrame);
    if (courseResults) b.parentNode.appendChild(courseResults);
  }

  const c=(SEOUL_COURSES||[]).find(x=>x.id===pid);
  if(!c||!CR.map)return;
  invalidateCourse();
  CR.target={km:c.km,min:c.minutes,pace:r1(c.minutes/c.km),activity:CR.target.activity};
  CR.start=[...c.start];
  CR.end=c.separate?[...c.end]:null;
  CR.separate=c.separate;
  updateCoursePoints();
  CR.cands=[{ll:c.ll.map(p=>[...p]),km:c.km,pointToPoint:c.separate,savedName:c.name,provider:'OSRM'}];
  showCourses();
  renderPois();
  if (CR.map) {
    try { CR.map.invalidateSize(); } catch {}
  }
  b.scrollIntoView({behavior:'smooth', block:'nearest'});
 }});
 if($('#btnFreeToggle'))$('#btnFreeToggle').onclick=toggleFreeTracking;
 if($('#chome'))$('#chome').onclick=saveHomeStart;
 $('#cfrom').onclick=()=>{CR.locating++;CR.separate=false;if($('#cdifferent'))$('#cdifferent').checked=false;CR.end=null;CR.picking='start';invalidateCourse();updateCoursePoints()};
 $('#cto').onclick=()=>{CR.locating++;CR.separate=true;if($('#cdifferent'))$('#cdifferent').checked=true;CR.picking='end';invalidateCourse();updateCoursePoints()};
 $('#cdifferent').onchange=e=>{CR.locating++;CR.separate=e.target.checked;CR.picking=!CR.start?'start':CR.separate&&!CR.end?'end':null;invalidateCourse();updateCoursePoints()};
 for(const id of ['ckm','cmin'])$('#'+id).oninput=()=>invalidateCourse();
 $('#cgo').onclick=()=>{const km=+$('#ckm').value,mn=+$('#cmin').value;if(!(Number.isFinite(km)&&km>=0.3&&km<=12&&Number.isFinite(mn)&&mn>=5&&mn<=60&&mn/km>=5&&mn/km<=30))return alert('거리와 시간을 확인해 주세요');CR.target={km,min:mn,pace:r1(mn/km),activity:CR.target.activity};CR.seed=0;$('#distanceMenu').open=false;$('#ci').textContent=`${km}km · ${mn}분`;CR.picking=null;updateCoursePoints();draw()};
 $('#crg').onclick=()=>{CR.seed++;draw()};$('#cst').onclick=()=>{if(CR.last&&!CR.err)startWorkout({activity:CR.target.activity||'빠르게 걷기',minutes:CR.target.min,disposition:'exercise'})};
 $('#cloc').onclick=()=>{const attempt=++CR.locating;if(!navigator.geolocation){$('#pointHint').textContent='현재 위치를 사용할 수 없어요. 지도를 눌러 출발점을 정해 주세요.';return}$('#pointHint').textContent='현재 위치를 찾는 중… 지도에서 직접 선택해도 돼요.';
  navigator.geolocation.getCurrentPosition(p=>{if(!active()||attempt!==CR.locating)return;const point=[p.coords.latitude,p.coords.longitude];if(!validPoint(point))return;setCoursePoint('start',point);CR.map.setView(point,16);if(CR.autoDraw){CR.autoDraw=false;draw()}},()=>{if(!active()||attempt!==CR.locating)return;CR.autoDraw=false;CR.picking='start';updateCoursePoints();$('#pointHint').textContent='현재 위치를 찾지 못했어요. 위치 권한을 확인하거나 지도를 눌러 출발점을 정해 주세요.'},{enableHighAccuracy:true,timeout:10000,maximumAge:60000})};
 CourseMaps.load().then(({api,provider})=>{const el=$('#map');if(!el||!active())return;
  if(CR.map){try{CR.map.remove()}catch(e){}CR.map=null}
  CR.provider=provider;CR.api=api;CR.map=api.map(el,{zoomControl:true});if(provider==='osm')api.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; OpenStreetMap contributors'}).addTo(CR.map);CR.layer=api.layerGroup().addTo(CR.map);CR.points=api.layerGroup().addTo(CR.map);CR.poiLayer=api.layerGroup().addTo(CR.map);$('#mapProvider').textContent=provider==='naver'?'네이버 지도':'백업: OpenStreetMap';
  CR.map.setView(CR.start||[37.5665,126.978],CR.start?15:13);
  const fix=()=>{if(CR.map&&el.isConnected)CR.map.invalidateSize()};requestAnimationFrame(fix);setTimeout(fix,300);
  CR.map.on('click',e=>{if(!active())return;const point=[e.latlng.lat,e.latlng.lng];if(!validPoint(point))return;if(!CR.picking){$('#pointHint').textContent='바꿀 지점의 선택 버튼을 누른 뒤 지도를 눌러 주세요.';return}setCoursePoint(CR.picking,point)});
  $('#cloc').disabled=false;$('#cfrom').disabled=false;$('#cto').disabled=false;updateCoursePoints();$('#cs').textContent='지점을 선택한 뒤 코스를 만들어 주세요.';renderSavedCourses();if(auto)begAuto();
 }).catch(()=>{if(active()){$('#mapProvider').textContent='지도를 불러오지 못했어요.';$('#cs').textContent='지도를 불러오지 못했어요. 인터넷 연결을 확인하고 다시 열어 주세요.';$('#pointHint').textContent='지도 연결 후 출발점과 귀환점을 선택할 수 있어요.'}})}

function renderPois(){
 if(!CR.map||!CR.poiLayer)return;
 CR.poiLayer.clearLayers();
 if(!CR.showToilets&&!CR.showStores)return;
 const bounds=CR.map.raw&&CR.map.raw.getBounds?CR.map.raw.getBounds():null;
 const inView=(lat,lng)=>{
  if(!bounds)return true;
  if(bounds.hasLatLng&&window.naver?.maps)return bounds.hasLatLng(new naver.maps.LatLng(lat,lng));
  if(bounds.contains)return bounds.contains([lat,lng]);
  return true;
 };
 if(CR.showToilets&&SEOUL_AMENITIES.toilets){
  SEOUL_AMENITIES.toilets.forEach(t=>{
   if(inView(t.lat,t.lng)){
    CR.api.poiMarker([t.lat,t.lng],{className:'toilet',icon:'🚻',title:t.name}).addTo(CR.poiLayer).bindTooltip(t.name);
   }
  });
 }
 if(CR.showStores&&SEOUL_AMENITIES.stores){
  SEOUL_AMENITIES.stores.forEach(s=>{
   if(inView(s.lat,s.lng)){
    CR.api.poiMarker([s.lat,s.lng],{className:'store',icon:'🏪',title:s.name}).addTo(CR.poiLayer).bindTooltip(s.name);
   }
  });
 }
}

let freeTimerIv=null;
function calcDistance(p1,p2){
 const R=6371;const dLat=(p2[0]-p1[0])*Math.PI/180;const dLng=(p2[1]-p1[1])*Math.PI/180;
 const a=Math.sin(dLat/2)*Math.sin(dLat/2)+Math.cos(p1[0]*Math.PI/180)*Math.cos(p2[0]*Math.PI/180)*Math.sin(dLng/2)*Math.sin(dLng/2);
 return R*2*Math.atan2(Math.sqrt(a),Math.sqrt(1-a));
}
function toggleFreeTracking(){
 if(CR.freeTracking){
  CR.freeTracking=false;
  if(CR.freeWatchId){navigator.geolocation.clearWatch(CR.freeWatchId);CR.freeWatchId=null}
  if(freeTimerIv){clearInterval(freeTimerIv);freeTimerIv=null}
  const elMin=Math.max(1,Math.round((Date.now()-CR.freeStartT)/60000));
  const km=r1(CR.freeDist);
  const avgSpeed=elMin>0?r1((km/(elMin/60))):0;
  modal('<h2>🎉 산책을 마쳤어요!</h2><div class="free-stats" style="margin:16px 0"><div class="free-stat-item"><span>총 걸은 시간</span><b>' + elMin + '분</b></div><div class="free-stat-item"><span>총 이동 거리</span><b>' + km + ' km</b></div><div class="free-stat-item"><span>평균 속도</span><b>' + avgSpeed + ' km/h</b></div></div><p class="mut small">오늘 걸은 산책 기록이 주간 운동 실천에 저장돼요.</p>' + rpeUI(avgSpeed>=4.5?5:3) + '<button id="btnSaveFree">운동 기록에 저장</button><button class="ghost" id="btnCloseFree">닫기</button>');
  bindRpe();
  $('#btnCloseFree').onclick=close;
  $('#btnSaveFree').onclick=()=>{
   const rpe=+$('#rpe').value;
   saveSess('빠르게 걷기',elMin,rpe,new Date(),rpe>=5?elMin:0);
   close();
   go('home');
  };
 }else{
  if(!navigator.geolocation)return alert('위치 권한을 켜주세요');
  CR.freeTracking=true;
  CR.freePoints=[];
  CR.freeDist=0;
  CR.freeStartT=Date.now();
  CR.freeLastPos=null;
  if($('#btnFreeToggle'))$('#btnFreeToggle').textContent='산책 종료 및 저장';
  if(freeTimerIv)clearInterval(freeTimerIv);
  freeTimerIv=setInterval(()=>{
   const sec=Math.floor((Date.now()-CR.freeStartT)/1000);
   if($('#freeTime'))$('#freeTime').textContent=fmt(sec);
   if($('#freeDist'))$('#freeDist').textContent=CR.freeDist.toFixed(2)+' km';
   const kmH=sec>10?r1((CR.freeDist/(sec/3600))):0;
   if($('#freeSpeed'))$('#freeSpeed').textContent=kmH+' km/h';
   if($('#freeIntensity')){
    if(kmH>=5.0){$('#freeIntensity').className='intensity-pill mod';$('#freeIntensity').textContent='✅ 중강도 속도 (시속 5km 이상)'}
    else if(kmH>=3.5){$('#freeIntensity').className='intensity-pill light';$('#freeIntensity').textContent='가벼운 걸음 (조금 더 빠르게)'}
    else{$('#freeIntensity').className='intensity-pill light';$('#freeIntensity').textContent='천천히 산책 중'}
   }
  },1000);
  CR.freeWatchId=navigator.geolocation.watchPosition(p=>{
   const pt=[p.coords.latitude,p.coords.longitude];
   if(CR.freeLastPos){
    const d=calcDistance(CR.freeLastPos,pt);
    if(d>0.003&&d<0.5){
     CR.freeDist+=d;
     CR.freePoints.push(pt);
     CR.freeLastPos=pt;
     if(CR.map&&CR.layer){
      CR.layer.clearLayers();
      CR.api.polyline(CR.freePoints,{color:'#1f8a6a',weight:6,opacity:0.9}).addTo(CR.layer);
      CR.map.setView(pt,16);
     }
    }
   }else{
    CR.freeLastPos=pt;
    CR.freePoints.push(pt);
    if(CR.map)CR.map.setView(pt,16);
   }
  },err=>{},{enableHighAccuracy:true,maximumAge:2000});
 }
}

function validPoint(p){return Array.isArray(p)&&p.length===2&&Number.isFinite(p[0])&&Number.isFinite(p[1])&&Math.abs(p[0])<85&&Math.abs(p[1])<=180}
function invalidateCourse(){drawing++;CR.savedId=null;if($('#csave'))$('#csave').hidden=true;if($('#routeSource'))$('#routeSource').hidden=true;CR.last=null;CR.err=true;CR.cands=[];if(CR.layer)CR.layer.clearLayers();if($('#cst')){$('#cst').disabled=true;$('#cst').textContent='코스 선택 후 시작'}if($('#cch'))$('#cch').innerHTML='';if($('#crg'))$('#crg').hidden=true;if($('#cs'))$('#cs').textContent='지점을 선택한 뒤 코스를 만들어 주세요.'}
function setCoursePoint(which,point){if(!validPoint(point))return;CR.locating++;CR[which]=point;CR.seed=0;CR.picking=which==='start'&&CR.separate&&!CR.end?'end':null;invalidateCourse();updateCoursePoints()}
function updateCoursePoints(){if(!$('#pointHint'))return;
 $('#cfrom').setAttribute('aria-pressed',String(!CR.separate&&CR.picking==='start'));
 $('#cto').setAttribute('aria-pressed',String(CR.separate||CR.picking==='end'));
 $('#pointHint').textContent=CR.picking==='end'?'지도에서 반환점을 눌러 주세요.':CR.picking==='start'?'현재 위치를 이용하거나 지도를 눌러 출발점을 정해 주세요.':CR.separate?'출발점과 반환점을 확인하고 코스를 만들어 주세요.':'출발점으로 돌아오는 순환 코스를 만들어요.';
 $('#pointStatus').textContent=(CR.start?'● 출발점 선택됨':'출발점 미선택')+(CR.separate?(CR.end?' · ◆ 반환점 선택됨':' · 반환점 미선택'):' · 같은 곳으로 반환');
 $('#cgo').disabled=!CR.map||!CR.start||(CR.separate&&!CR.end);if($('#chome'))$('#chome').disabled=!CR.start;
 if(!CR.points)return;CR.points.clearLayers();
 const mark=(point,label,color)=>CR.api.circleMarker(point,{radius:9,color:'#fff',weight:3,fillColor:color,fillOpacity:1,interactive:false}).addTo(CR.points).bindTooltip(label,{permanent:true,direction:'top',className:'point-label'});
 if(CR.start)mark(CR.start,CR.separate?'출발':'출발 · 반환 동일','#0b7a5a');if(CR.separate&&CR.end)mark(CR.end,'반환점','#2563eb');
}
const OSRM='https://routing.openstreetmap.de/routed-foot/route/v1/foot/';
const routeError=(code,message)=>Object.assign(new Error(message),{code});
let routeQueue=Promise.resolve(),routeNextAt=0,backupUntil=0;
function route(pts,generation=drawing){const pending=routeQueue.then(async()=>{
 const cancelled=()=>generation!==drawing||!$('#map');if(cancelled())throw routeError('cancelled','취소된 경로 요청');
 const wait=Math.max(0,routeNextAt-Date.now());if(wait)await new Promise(ok=>setTimeout(ok,wait));if(cancelled())throw routeError('cancelled','취소된 경로 요청');
 routeNextAt=Date.now()+1100;if(Date.now()<backupUntil)return backupRoute(pts,generation);const ac=new AbortController(),tm=setTimeout(()=>ac.abort(),12000);
 try{let r;try{r=await fetch(OSRM+pts.map(p=>p[1].toFixed(6)+','+p[0].toFixed(6)).join(';')+'?overview=full&geometries=geojson&continue_straight=true',{signal:ac.signal})}catch(e){throw routeError(ac.signal.aborted?'timeout':'network',ac.signal.aborted?'경로 서버 응답이 늦어지고 있어요. 잠시 후 다시 시도해 주세요.':'경로 서버에 연결하지 못했어요. 인터넷 연결을 확인하거나 잠시 후 다시 시도해 주세요.')}
 if(cancelled())throw routeError('cancelled','취소된 경로 요청');if(r.status===429)throw routeError('rate','경로 요청이 많아요. 잠시 후 다시 시도해 주세요.');if(!r.ok)throw routeError('server','경로 서버가 요청을 처리하지 못했어요. 잠시 후 다시 시도해 주세요.');
 let j;try{j=await r.json()}catch{throw routeError('invalid','경로 서버의 응답을 확인하지 못했어요. 다시 시도해 주세요.')}
 if(j.code==='NoRoute'||j.code==='NoSegment')throw routeError('no_route','선택한 지점 사이의 도보 경로를 찾지 못했어요. 지점을 바꿔 주세요.');
 const rt=j.routes&&j.routes[0];if(!rt||!Number.isFinite(rt.distance)||rt.distance<=0||!Array.isArray(rt.geometry?.coordinates)||rt.geometry.coordinates.length<2||rt.geometry.coordinates.length>20000||!rt.geometry.coordinates.every(c=>Array.isArray(c)&&validPoint([c[1],c[0]])))throw routeError('invalid','경로 서버의 응답을 확인하지 못했어요. 다시 시도해 주세요.');return {...rt,provider:'OSRM'};
 }catch(e){if(cancelled())throw routeError('cancelled','취소된 경로 요청');if(!['network','timeout','server','invalid'].includes(e.code))throw e;clearTimeout(tm);if($('#cs'))$('#cs').textContent='다른 경로 서비스로 코스를 확인하고 있어요…';try{const result=await backupRoute(pts,generation);backupUntil=Date.now()+300000;return result}catch(backup){if(backup.code==='unavailable'){throw e}throw backup}}finally{clearTimeout(tm)}
 });routeQueue=pending.catch(()=>{});return pending}

async function backupRoute(pts,generation){const ac=new AbortController(),timer=setTimeout(()=>ac.abort(),15000);try{
 const response=await fetch('/api/route',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({points:pts}),signal:ac.signal});if(generation!==drawing||!$('#map'))throw routeError('cancelled','취소된 경로 요청');const data=await response.json();
 if(!response.ok){const messages={rate:'경로 요청이 많아요. 잠시 후 다시 시도해 주세요.',no_route:'선택한 지점 사이의 도보 경로를 찾지 못했어요.',unavailable:'백업 경로를 이용할 수 없어요.'};throw routeError(messages[data.code]?data.code:'backup',messages[data.code]||'백업 경로에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.')}
 const rt=data.routes?.[0];if(data.provider!=='openrouteservice'||!rt||!Number.isFinite(rt.distance)||rt.distance<=0||rt.distance>20000||!Array.isArray(rt.geometry?.coordinates)||rt.geometry.coordinates.length<2||rt.geometry.coordinates.length>20000||!rt.geometry.coordinates.every(c=>Array.isArray(c)&&validPoint([c[1],c[0]])))throw routeError('backup','백업 경로 정보를 확인하지 못했어요.');return {...rt,provider:'openrouteservice'};
 }catch(e){if(e.code)throw e;throw routeError('backup','백업 경로에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.')}finally{clearTimeout(timer)}}

// ---- 코스 품질 점수 (순수 함수: node 테스트 가능) ----
const LQ={
 xy(ll,o){const k=Math.cos(o[0]*Math.PI/180);return ll.map(p=>[(p[1]-o[1])*111320*k,(p[0]-o[0])*111320])},
 len(P){let d=0;for(let i=1;i<P.length;i++)d+=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);return d},
 resample(P,step=10){const o=[P[0]];let acc=0;for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]);let t=step-acc;while(t<=L){o.push([a[0]+(b[0]-a[0])*t/L,a[1]+(b[1]-a[1])*t/L]);t+=step}acc=(acc+L)%step}return o},
 // 겹침: 경로상 60m 이상 떨어진 다른 지점과 15m 안에 붙는 비율 (들락날락·되돌아오기)
 overlap(P){const Q=LQ.resample(P,10),n=Q.length;if(n<3)return 0;let c=0;for(let i=0;i<n;i++){for(let j=0;j<n;j++){if(Math.abs(i-j)<6||n-Math.abs(i-j)<6)continue;if(Math.hypot(Q[i][0]-Q[j][0],Q[i][1]-Q[j][1])<15){c++;break}}}return c/n},
 // 둥근 정도: 4πA/P² (원=1, 왕복선=0)
 round(P){let a=0;for(let i=1;i<P.length;i++)a+=P[i-1][0]*P[i][1]-P[i][0]*P[i-1][1];const L=LQ.len(P);return L?Math.min(1,4*Math.PI*Math.abs(a/2)/(L*L)):0},
 // 비슷한 정도: a의 점 중 b에서 25m 안에 있는 비율
 similar(a,b,o){const A=LQ.resample(LQ.xy(a,o),20),B=LQ.resample(LQ.xy(b,o),10);if(!A.length)return 1;let n=0;for(const p of A)if(B.some(q=>Math.hypot(p[0]-q[0],p[1]-q[1])<25))n++;return n/A.length},
 score(ll,o,wantKm){
 const P=LQ.xy(ll,o),km=LQ.len(P)/1000,err=Math.abs(km-wantKm)/wantKm,ov=LQ.overlap(P),rd=LQ.round(P);
 // 경로 상에 공원/수변/돌담길 등 쾌적 보행길(Green Anchor) 근접 보너스
 let anchorBonus = 0;
 for(const a of GREEN_ANCHORS){
  if(ll.some(p => Math.hypot((p[0]-a.lat)*111320, (p[1]-a.lng)*111320*Math.cos(o[0]*Math.PI/180)) < 120)){
   anchorBonus += 1.5;
  }
 }
 return {km,err,ov,rd,s:err*5 + ov*3 + (1-rd)*2.5 - Math.min(3.0, anchorBonus)};
}
};

// 서울 주요 쾌적 보행길 (공원, 천변, 고궁 둘레길 우선 경유 앵커)
const GREEN_ANCHORS = [
  { name: '덕수궁 돌담길/정동길', lat: 37.5645, lng: 126.9735, wts: 3 },
  { name: '청계천 산책로', lat: 37.5695, lng: 126.9850, wts: 3 },
  { name: '남산둘레길 북측순환로', lat: 37.5530, lng: 126.9920, wts: 3 },
  { name: '여의도 한강공원 수변길', lat: 37.5285, lng: 126.9360, wts: 3 },
  { name: '반포 서래섬 한강수변길', lat: 37.5090, lng: 126.9920, wts: 3 },
  { name: '서울숲 숲길 산책로', lat: 37.5445, lng: 127.0385, wts: 3 },
  { name: '올림픽공원 몽촌토성길', lat: 37.5210, lng: 127.1240, wts: 3 },
  { name: '상암 평화의공원 난지연못길', lat: 37.5665, lng: 126.8925, wts: 3 },
  { name: '보라매공원 트랙길', lat: 37.4935, lng: 126.9185, wts: 3 },
  { name: '북서울꿈의숲 월영지길', lat: 37.6215, lng: 127.0425, wts: 3 },
  { name: '양재천 메타세쿼이아 수변길', lat: 37.4855, lng: 127.0620, wts: 3 }
];

function getNearestAnchor(s, maxKm){
 let best=null, minD=Infinity;
 for(const a of GREEN_ANCHORS){
  const d = calcDistance(s, [a.lat, a.lng]);
  if(d <= maxKm && d < minD){
   minD = d;
   best = { ...a, dist: d };
  }
 }
 return best;
}

function loopPts(s,rKm,rot,n=4){
 const k=Math.cos(s[0]*Math.PI/180);
 // 주변 쾌적 보행길(공원, 천변, 돌담길 등)이 목표 거리 안에 있으면 해당 방향으로 경유점을 끌어당김
 const anchor = getNearestAnchor(s, rKm * 2.2);
 let cLat=s[0]+rKm/111.32*Math.cos(rot), cLon=s[1]+rKm/(111.32*k)*Math.sin(rot);
 if(anchor && anchor.dist > 0.05){
  // 앵커 방향으로 중심점을 45% 유인
  const aAngle = Math.atan2((anchor.lng - s[1]) * k, anchor.lat - s[0]);
  const diff = Math.abs(rot - aAngle);
  if(diff < Math.PI * 0.75){
   cLat = cLat * 0.55 + anchor.lat * 0.45;
   cLon = cLon * 0.55 + anchor.lng * 0.45;
  }
 }
 const pts=[s];
 for(let i=1;i<n;i++){
  const a=rot+Math.PI+i*2*Math.PI/n;
  pts.push([cLat+rKm/111.32*Math.cos(a),cLon+rKm/(111.32*k)*Math.sin(a)]);
 }
 pts.push(s);
 return pts;
}
async function tryLoop(s,r,rot,n,want,generation){try{const rt=await route(loopPts(s,r,rot,n),generation);const ll=rt.geometry.coordinates.map(c=>[c[1],c[0]]);return{ll,r,rot,n,provider:rt.provider,...LQ.score(ll,s,want)}}catch(e){if(e.code==='no_route')return null;throw e}}
const CC=['#0b7a5a','#2563eb','#ea7a12'];
// 겹침 한도: 기존 1차 선택 기준(0.35)을 2차 선택까지 모든 단계에 적용한다. 같은 길을 되돌아오는 왕복에 가까운 경로는 순환 코스로 뽑지 않는다.
const MAX_OV=0.35;
// c는 점수 오름차순. 1차: 서로 다른 방향·모양, 2차: 모양만 다르면 채움. 두 단계 모두 시간 안(fit)이고 겹침이 한도 이하여야 한다.
function chooseLoops(c,fit,same){const pick=[],ok=x=>fit(x)&&x.ov<=MAX_OV;
 for(const x of c){if(!ok(x)||pick.some(p=>Math.abs(p.rot-x.rot)<0.01||same(p,x)))continue;pick.push(x);if(pick.length===3)break}
 for(const x of c){if(pick.length>=3)break;if(ok(x)&&!pick.includes(x)&&!pick.some(p=>same(p,x)))pick.push(x)}
 return pick}
let drawing=0;
async function draw(){const view=CR.view,generation=drawing+1;try{await drawCourse()}catch(e){if(e.code!=='cancelled'&&generation===drawing&&view===CR.view&&$('#cs'))$('#cs').textContent=e.message||'경로를 확인하지 못했어요. 다시 시도해 주세요.'}}
async function drawCourse(){if(!CR.start||!CR.map||(CR.separate&&!CR.end))return;const my=++drawing,t=CR.target,want=t.km,s=[...CR.start],end=CR.separate?[...CR.end]:null;const cs=$('#cs');if(!cs)return;CR.savedId=null;$('#csave').hidden=true;$('#routeSource').hidden=true;CR.last=null;CR.err=true;CR.layer.clearLayers();CR.cands=[];$('#cst').disabled=true;$('#crg').hidden=true;cs.textContent=end?'출발점에서 귀환점까지 도보 경로를 찾는 중…':'여러 순환 코스를 비교하는 중…';$('#cch').innerHTML='';
 if(end){try{const rt=await route([s,end],my);if(my!==drawing||!cs.isConnected)return;const km=rt.distance/1000,minutes=Math.ceil(km*t.pace);if(minutes>t.min){cs.textContent=`두 지점 사이 도보 약 ${km.toFixed(2)}km · ${minutes}분으로 선택한 ${t.min}분을 넘어요. 지점이나 시간을 조정해 주세요.`;return}CR.cands=[{ll:rt.geometry.coordinates.map(c=>[c[1],c[0]]),km,pointToPoint:true,provider:rt.provider}];showCourses()}catch(e){if(my===drawing&&cs.isConnected&&e.code!=='cancelled')cs.textContent=e.message}return}

 // 후보 6방향 → 거리 보정(최대 2회) → 시간 안에 드는 서로 다른 코스 3개. 실제 도로는 직선보다 길어 목표의 90%를 겨냥한다.
 const tgt=want*0.9,base=(CR.seed*0.9+0.3),r0=tgt/(2*Math.PI)*0.75;let c=[];
 for(let i=0;i<6;i++){if(my!==drawing||!cs.isConnected)return;cs.textContent=`순환 코스 확인 중 · ${i+1}/6`;const candidate=await tryLoop(s,r0,base+i*Math.PI/3,5,want,my);if(candidate)c.push(candidate)}if(my!==drawing||!cs.isConnected)return;
 const fit=x=>Math.ceil(x.km*t.pace)<=t.min&&x.km>=want*0.5;
 for(let k=0;k<2&&c.length;k++){const best=new Map();for(const x of c){const b=best.get(x.rot);if(!b||Math.abs(x.km-tgt)<Math.abs(b.km-tgt))best.set(x.rot,x)}
  const good=[...best.values()].filter(x=>fit(x)&&Math.abs(x.km-tgt)/tgt<0.2).length;if(good>=3&&k>0)break;
  const todo=[...best.values()].filter(x=>Math.abs(x.km-tgt)/tgt>=0.12).sort((a,b)=>Math.abs(a.km-tgt)-Math.abs(b.km-tgt)).slice(0,4);if(!todo.length)break;
  for(const x of todo){if(my!==drawing||!cs.isConnected)return;cs.textContent=`코스 거리 맞추는 중 · ${k+1}/2`;const m=await tryLoop(s,x.r*Math.max(0.35,Math.min(1.8,tgt/x.km)),x.rot,x.n,want,my);if(m)c.push(m)}}
 if(my!==drawing||!cs.isConnected)return;
 c.sort((a,b)=>a.s-b.s);const pick=[],same=(a,b)=>LQ.similar(a.ll,b.ll,s)>0.85;
 pick.push(...chooseLoops(c,fit,same));
 pick.sort((a,b)=>a.s-b.s);
 if(!CR.map)return;CR.layer.clearLayers();
 if(!pick.length){CR.cands=[];CR.last=null;CR.err=true;const loops=c.filter(x=>x.ov<=MAX_OV).length;cs.textContent=(c.length&&!loops?`찾은 도보 경로 ${c.length}개가 모두 같은 길을 되돌아오는 왕복에 가까워서 순환 코스로 보여드리지 않아요. 왕복이나 직선 원으로 대신 그리지 않았어요. 출발점을 큰길·공원 쪽으로 옮기거나 시간을 늘려 보세요.`:'이 시간 안에 돌아오는 도보 경로를 찾지 못했어요. 출발점을 바꾸거나 다시 시도해 주세요.')+' 홈에서는 지도 없이 운동을 시작할 수 있어요.';return}else CR.cands=pick;
 showCourses()}
function showCourses(){CR.map.invalidateSize();CR.map.fitBounds(CR.cands.flatMap(x=>x.ll),{padding:[36,36],animate:false});CR.lines=CR.cands.map((x,i)=>{const pl=CR.api.polyline(x.ll,{color:CC[i],weight:4,opacity:.45,bubblingMouseEvents:false}).addTo(CR.layer);pl.on('click',()=>selC(i));return pl});
 const ch=$('#cch');ch.innerHTML=CR.cands.map((x,i)=>`<button class="ghost chip cc" data-ci="${i}" style="--c:${CC[i]}">${x.savedName?esc(x.savedName):x.pointToPoint?'출발 → 귀환':'코스 '+'ABC'[i]} · ${x.km.toFixed(2)}km · 약 ${Math.ceil(x.km*CR.target.pace)}분</button>`).join('');ch.querySelectorAll('[data-ci]').forEach(b=>b.onclick=()=>selC(+b.dataset.ci));
 CR.err=false;$('#cst').disabled=false;$('#cst').textContent='운동 시작';$('#crg').hidden=CR.separate||!!CR.cands[0].savedName;selC(0)}
function selC(i){const x=CR.cands&&CR.cands[i];if(!x||!$('#cs'))return;const t=CR.target;if(CR.sel!==i&&!x.savedName)CR.savedId=null;CR.sel=i;
 CR.lines.forEach((pl,j)=>{pl.setStyle({weight:j===i?7:4,opacity:j===i?.95:.35});if(j===i)pl.bringToFront()});
 document.querySelectorAll('#cch .cc').forEach((b,j)=>b.classList.toggle('on',j===i));
 const est=Math.ceil(x.km*t.pace);CR.last={km:r1(x.km),min:est};
 $('#routeSource').hidden=false;$('#routeSource').innerHTML=x.provider==='openrouteservice'?'경로: © <a href="https://openrouteservice.org/" target="_blank" rel="noopener noreferrer">openrouteservice.org</a> by HeiGIT · Map data © OpenStreetMap contributors':'경로: OSRM · Map data © OpenStreetMap contributors';
 const fits=est<=t.min;CR.err=!fits;$('#cst').disabled=!fits;$('#csave').hidden=!fits;$('#csave').textContent=CR.savedId?'이름 변경':'저장';
 $('#cs').textContent=`${x.savedName?'저장한 코스':x.pointToPoint?'출발 → 귀환':'출발점으로 돌아오기'} · ${x.km.toFixed(2)}km · 약 ${est}분`+(typeof x.ov==='number'&&!x.savedName&&!x.pointToPoint?` · 목표 ${t.km}km 대비 ${Math.round((x.km/t.km-1)*100)>0?'+':''}${Math.round((x.km/t.km-1)*100)}%`+(Math.round(x.ov*100)>=1?` · ⚠ 같은 길을 다시 지나는 구간 ${Math.round(x.ov*100)}% (출발점 주변 길 때문일 수 있어요)`:' · 같은 길 되풀이 없음'):'')
  +(!fits?` · 오늘 계획 ${t.min}분보다 길어요. 더 짧은 코스를 선택해 주세요.`:'')}

// Saved routes stay on this device, alongside existing exercise records.
function validSavedCourse(c){return !!c&&c.version===1&&typeof c.id==='string'&&/^[a-zA-Z0-9-]{1,80}$/.test(c.id)&&typeof c.name==='string'&&!!c.name.trim()&&c.name.length<=40&&typeof c.createdAt==='string'&&Number.isFinite(Date.parse(c.createdAt))&&validPoint(c.start)&&typeof c.separate==='boolean'&&(!c.separate||validPoint(c.end))&&Number.isFinite(c.km)&&c.km>0&&c.km<=100&&Number.isFinite(c.minutes)&&c.minutes>=5&&c.minutes<=60&&Number.isFinite(c.pace)&&c.pace>=5&&c.pace<=30&&Array.isArray(c.ll)&&c.ll.length>=2&&c.ll.length<=20000&&c.ll.every(validPoint)}
function savedCourses(){return Array.isArray(S.savedCourses)?S.savedCourses.filter(validSavedCourse).slice(0,10):[]}
function writeSavedCourses(items){if(items.length>10||!items.every(validSavedCourse)||JSON.stringify(items).length>1000000)throw new Error('저장 공간을 줄이려면 사용하지 않는 코스를 삭제해 주세요.');const previous=S.savedCourses;S.savedCourses=items;try{save()}catch{S.savedCourses=previous;throw new Error('기기 저장 공간이 부족하거나 저장이 차단됐어요. 기존 기록은 유지돼요.')}}
function renderSavedCourses(){const list=$('#savedCourseList');if(!list)return;const routes=savedCourses();list.innerHTML=routes.length?routes.map(c=>`<div class="saved-course"><button class="ghost saved-open" data-load-course="${c.id}" ${CR.map?'':'disabled'}><b>${esc(c.name)}</b><span>${c.km.toFixed(2)}km · ${c.separate?'출발 → 귀환':'한 바퀴'}</span></button><div class="saved-actions"><button class="ghost" data-rename-course="${c.id}" aria-label="${esc(c.name)} 이름 바꾸기">이름</button><button class="ghost" data-delete-course="${c.id}" aria-label="${esc(c.name)} 삭제">삭제</button></div></div>`).join(''):'<p class="small mut">마음에 드는 코스를 만든 뒤 저장해 두세요.</p>';
 list.querySelectorAll('[data-load-course]').forEach(b=>b.onclick=()=>loadSavedCourse(b.dataset.loadCourse));list.querySelectorAll('[data-rename-course]').forEach(b=>b.onclick=()=>saveCourseDialog(b.dataset.renameCourse));list.querySelectorAll('[data-delete-course]').forEach(b=>b.onclick=()=>{const c=savedCourses().find(c=>c.id===b.dataset.deleteCourse);if(!c||!confirm(`‘${c.name}’ 코스를 삭제할까요?`))return;try{writeSavedCourses(savedCourses().filter(x=>x.id!==c.id));if(CR.savedId===c.id){invalidateCourse();updateCoursePoints()}renderSavedCourses();$('#courseNotice').textContent='코스를 삭제했어요.'}catch(e){$('#courseNotice').textContent=e.message}})}
function saveCourseDialog(id=CR.savedId){const existing=savedCourses().find(c=>c.id===id);const x=CR.cands&&CR.cands[CR.sel];if(!existing&&(!x||!CR.last||CR.err))return;
 const snapshot=existing?JSON.parse(JSON.stringify(existing)):{version:1,id:crypto.randomUUID(),name:'',createdAt:new Date().toISOString(),start:[...CR.start],end:CR.separate?[...CR.end]:null,separate:CR.separate,km:x.km,minutes:CR.target.min,pace:CR.target.pace,ll:x.ll.map(p=>[...p]),source:x.provider==='openrouteservice'?'openrouteservice':'OSRM'};
 modal(`<h2>${existing?'코스 이름 바꾸기':'코스 저장'}</h2><label for="courseName">코스 이름</label><input id="courseName" maxlength="40" value="${esc(existing?existing.name:'내 걷기 코스')}" placeholder="예: 집 앞 공원 한 바퀴"><p class="small mut">출발·귀환 위치와 경로가 이 기기에 저장돼요. 다른 기기에는 자동으로 옮겨지지 않아요.</p><p id="courseSaveError" role="alert"></p><button id="courseSaveConfirm">저장</button><button class="ghost" id="courseSaveCancel">취소</button>`);
 $('#courseSaveCancel').onclick=close;$('#courseSaveConfirm').onclick=()=>{const name=$('#courseName').value.trim();if(!name){$('#courseSaveError').textContent='코스 이름을 입력해 주세요.';return}const entry={...snapshot,name},items=savedCourses(),index=items.findIndex(c=>c.id===entry.id);if(index<0)items.unshift(entry);else items[index]=entry;
 try{writeSavedCourses(items);if(!existing)CR.savedId=entry.id;if(CR.savedId===entry.id&&x&&x.savedName)x.savedName=name;close();renderSavedCourses();$('#courseNotice').textContent='저장했어요. 다음에는 코스 이름을 눌러 바로 불러오세요.';if(CR.last)selC(CR.sel)}catch(e){$('#courseSaveError').textContent=e.message}};$('#courseName').focus()}
function loadSavedCourse(id){const c=savedCourses().find(c=>c.id===id);if(!c||!CR.map)return;$('#savedCourseMenu').open=false;const today=todayWorkout();if(!today.minutes){go('home');return}invalidateCourse();CR.locating++;CR.savedId=c.id;CR.start=[...c.start];CR.end=c.separate?[...c.end]:null;CR.separate=c.separate;CR.picking=null;const pace=today.activity==='가벼운 걷기'?Math.max(15,c.pace):c.pace;CR.target={km:c.km,min:Math.min(c.minutes,today.minutes),pace,activity:today.activity};$('#cdifferent').checked=c.separate;$('#ckm').value=c.km.toFixed(2);$('#cmin').value=CR.target.min;$('#ci').textContent=`${c.km.toFixed(2)}km · ${CR.target.min}분`;updateCoursePoints();CR.cands=[{ll:c.ll.map(p=>[...p]),km:c.km,pointToPoint:c.separate,savedName:c.name,savedAt:c.createdAt,provider:c.source==='openrouteservice'?'openrouteservice':'OSRM'}];showCourses();$('#courseNotice').textContent='저장한 경로를 불러왔어요. 경로 서버에 다시 요청하지 않았어요.'}


// ===== AI 코치 (Workers AI, /api/coach). 기록은 기기에만, 요청엔 최소 정보만 보냄 =====
let lastAsk=0,CO=null,asking=false;
function ctx(text){const st=stats(),td=ymd(new Date()),prefs=S.todayPrefs&&S.todayPrefs.date===td?S.todayPrefs:{};return{mode:S.mode,goal:G(),done:st.m,weekday:(new Date().getDay()+6)%7,plan:{days:planDays(),minutes:sessMin()},pace:S.pace||10,availableMinutes:prefs.minutes||null,condition:S.cond[td]||'good',
 recent:[...S.sessions].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,5).map(s=>({daysAgo:Math.max(0,Math.round((Date.now()-new Date(s.date))/864e5)),act:s.act,min:s.min,rpe:s.rpe})),text:String(text||'').slice(0,300)}}
function coach(){app.innerHTML=`<div class="card"><h2>상황에 맞게 계획을 조정해요</h2><p>예방과 치료 후 운동 실천을 위해 오늘 할 운동·시간·방법을 함께 정해요.</p><label for="cq">오늘 상황이나 궁금한 점</label><textarea id="cq" maxlength="300" rows="3" placeholder="예: 오늘은 20분만 걸을 수 있어요"></textarea><div class="chips">${['오늘 20분만 걸을 수 있어','피곤해서 짧게 하고 싶어','며칠 못 했는데 다시 시작하고 싶어','이번 주 3일, 20분씩 계획해줘'].map(x=>`<button class="ghost chip" data-q="${x}">${x}</button>`).join('')}</div><p class="mut small">질문을 보내면 질문·선택한 몸 상태·이번 주 진행량·최근 운동 최대 5건을 AI 서비스(Cloudflare Workers AI)로 전송해요. 이름이나 연락처는 적지 마세요.</p><button id="cask" ${asking?'disabled':''}>${asking?'답변을 기다리는 중…':'코치에게 묻기'}</button></div><div id="cout" aria-live="polite">${CO?coRender(CO):''}</div>`;
 app.querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>{$('#cq').value=b.dataset.q});$('#cask').onclick=ask;bindCo()}
async function ask(){if(asking)return;const q=$('#cq').value.trim();if(!q)return alert('궁금한 점을 적어 주세요');if(Date.now()-lastAsk<3000)return;lastAsk=Date.now();asking=true;$('#cask').disabled=true;$('#cout').innerHTML='<div class="card"><p>오늘 상황에 맞는 계획을 확인하고 있어요…</p></div>';const ac=new AbortController(),timeout=setTimeout(()=>ac.abort(),25000),context=ctx(q);
 try{const r=await fetch('/api/coach',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(context),signal:ac.signal});const j=await r.json();if(!r.ok||j.error)throw new Error('unavailable');CO={...Plan.normalizeProposal(j,context),fallback:j.fallback===true}}
 catch{const t=todayWorkout();CO={...Plan.normalizeProposal({disposition:t.disposition,today:t,message:'AI 연결 없이 질문 내용은 확인하지 못했어요. 홈에서 선택한 몸 상태를 기준으로 한 기본 계획이에요. '+t.reason,safety:'새로운 증상이나 운동 관련 걱정이 있다면 운동을 시작하기 전에 의료진과 확인해 주세요.',plan:null,sources:[]},context),fallback:true}}
 finally{clearTimeout(timeout);asking=false}
 if(activeView==='coach'&&$('#cout')){$('#cout').innerHTML=coRender(CO);$('#cask').disabled=false;bindCo()}}
function coRender(c){const t=c.today,pl=c.plan,canStart=c.disposition==='exercise'&&t.minutes>0;
 return`<div class="card"><p class="tag">${c.fallback?'기본 계획 · AI 연결 없이 안내':'AI 코치의 제안'}</p><h2>${canStart?esc(t.activity)+' · '+t.minutes+'분':'오늘은 운동보다 몸 상태 확인'}</h2><p style="white-space:pre-line">${esc(c.message||'')}</p>${canStart?guideHTML(t):''}${c.safety?`<p class="note">${esc(c.safety)}</p>`:''}${pl?`<div class="plan-preview"><h3>이번 주 계획 제안</h3><p>${pl.days.map(d=>DN[d]).join('·')}요일 · 매회 ${pl.minutes}분 (총 ${pl.days.length*pl.minutes}분, 준비·마무리 포함)</p><p class="mut small">주간 목표 ${G()} ${U()}는 유지하고 이번 주 실천 계획만 바꿔요.</p><button class="ghost" id="cpl">요일과 시간 함께 적용</button></div>`:''}${canStart?'<button id="cstart">제안한 운동 시작하기</button>':''}${canStart&&['걷기','빠르게 걷기','가벼운 걷기'].includes(t.activity)?'<button class="ghost" id="cmap">이 시간에 맞는 걷기 코스 보기</button>':''}${c.sources.length?`<p class="cite">참고 근거: ${c.sources.map(esc).join(', ')} · AI가 제안한 시간과 나눔 방식은 개인의 임상 처방이 아니에요.</p>`:''}</div>`}
function bindCo(){if(!CO)return;const c=CO,t=c.today;
 if($('#cstart'))$('#cstart').onclick=()=>startWorkout(t);
 if($('#cmap'))$('#cmap').onclick=()=>{const pace=t.paceMinPerKm||S.pace||10;CR.target={min:t.minutes,km:r1(t.minutes/pace),pace,activity:t.activity};CR.seed=0;go('course')};
 if($('#cpl'))$('#cpl').onclick=()=>{const p=Plan.weeklyPlan(c.plan);if(!p)return;S.weekPlan={...p,week:wk()};save();go('home')}}

const V={home,coach,course,timer,check,history,info,settings};
function go(v){if(v!=='course'){drawing++;CR.view=(CR.view||0)+1;CR.setHome=false;CR.autoDraw=false;if(CR.map){try{CR.map.remove()}catch{}CR.map=null}}activeView=v;document.body.dataset.view=v;if(!S.setup)return setup();document.getElementById('nav').hidden=false;document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b.dataset.v===v));applyTheme();V[v]();scrollTo(0,0)}
function navTo(v){const m=$('#modal');if(!m.hidden){m.hidden=true;m.innerHTML=''}
 if(!S.setup){setup();return}
 try{go(v)}catch(err){app.innerHTML='<div class="card note"><h2>화면을 여는 중 문제가 생겼어요</h2><p>'+esc(String(err&&err.message||err))+'</p><button onclick="location.reload()">다시 열기</button></div>'}}
document.querySelectorAll('nav button[data-v]').forEach(b=>b.addEventListener('click',()=>navTo(b.dataset.v)));
document.getElementById('modal').addEventListener('click',e=>{if(e.target.id==='modal'&&!document.querySelector('#modal #a1'))close()});
applyTheme();go('home');

fetch('/version.json?t=' + Date.now()).then(r=>r.json()).then(j=>{
  if(j&&j.v&&window.APPV&&j.v!==window.APPV){
    if('caches' in window){
      caches.keys().then(keys=>Promise.all(keys.map(k=>caches.delete(k))));
    }
    if('serviceWorker' in navigator){
      navigator.serviceWorker.getRegistrations().then(regs=>{for(const r of regs)r.unregister()});
    }
    setTimeout(()=>location.reload(), 300);
  }
}).catch(()=>{});
if('serviceWorker'in navigator){const had=!!navigator.serviceWorker.controller;let rl=0;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had&&!rl&&!T.run&&!T.acc){rl=1;location.reload()}});navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'}).then(r=>r.update()).catch(()=>{})}
