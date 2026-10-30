'use strict';
const K='modex.v1',$=s=>document.querySelector(s),app=$('#app');
const D={setup:false,mode:'prevent',age:60,rest:'',goalMin:150,goalSess:3,baseMet:0,goalMet:10,cond:{},theme:'auto',sessions:[],reviewed:{},celebrated:{}};
let S;try{S=Object.assign({},D,JSON.parse(localStorage.getItem(K)||'{}'))}catch(e){S={...D}}
// 데이터 이전: 예전 '암 생존자'(survivor)와 '삶의 질'(qol) 모드 → 대장암 생존자(crc). 평소 운동량이 없으면 홈에서 물어봄
if(S.mode==='survivor'||S.mode==='qol'){S.mode='crc';if(!S.baseSet){S.needBase=true;S.goalMet=5;S.goalSess=Math.max(3,S.goalSess||3)}delete S.ctype;localStorage.setItem(K,JSON.stringify(S))}if(!['prevent','crc'].includes(S.mode))S.mode='prevent';
// 모드별 설정. design: 권고를 바탕으로 앱에서 정한 값
const M={
 prevent:{name:'대장암 예방',icon:'🛡️',desc:'일반인 · 대장(결장)암 위험을 낮추는 활동량',opts:[[150,3,'권장 최소: 주 150분 (50분 × 3일 빠르게 걷기)'],[225,3,'중간: 주 225분 (75분 × 3일)'],[300,5,'권장 상한: 주 300분 (60분 × 5일)']],def:0,cap:60,step:30,top:300,safe:false},
 crc:{name:'대장암 생존자',icon:'🎯',desc:'CHALLENGE 시험 방식: 평소보다 주 10 MET-시간 더',safe:true,cap:60}};
const MET={'걷기':3,'빠르게 걷기':4,'조깅':7,'자전거':6,'수영':6,'근력운동':3.5,'기타':4};
const isC=()=>S.mode==='crc';
const save=()=>localStorage.setItem(K,JSON.stringify(S));
const ACTS=['걷기','빠르게 걷기','조깅','자전거','수영','근력운동','기타'];
const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const ymd=x=>`${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`;
function wk(d=new Date()){const x=new Date(d);x.setHours(0,0,0,0);x.setDate(x.getDate()-((x.getDay()+6)%7));return ymd(x)}
function prevWk(){const d=new Date(wk()+'T00:00');d.setDate(d.getDate()-7);return wk(d)}
const lvl=r=>r>=7?'vig':r>=5?'mod':'light';
const credit=s=>s.act==='근력운동'&&s.rpe<5?0:lvl(s.rpe)==='vig'?s.min*2:lvl(s.rpe)==='mod'?s.min:0;
const metH=s=>s.act==='근력운동'||s.rpe<5?0:Math.round((MET[s.act]||4)*s.min/60*10)/10;
const r1=x=>Math.round(x*10)/10;
// 진행값: crc 모드는 MET-시간(평소 대비 추가분), 나머지는 인정 분
const G=()=>isC()?r1(S.baseMet+S.goalMet):S.goalMin,U=()=>isC()?'MET-시간':'분';
function stats(w=wk()){const ss=S.sessions.filter(s=>wk(new Date(s.date))===w);const mins=ss.reduce((a,s)=>a+credit(s),0),met=r1(ss.reduce((a,s)=>a+metH(s),0));const m=isC()?met:mins;
 const sd=new Set(ss.filter(s=>s.act==='근력운동').map(s=>ymd(new Date(s.date)))).size;return{ss,m,mins,met,n:ss.filter(s=>credit(s)>0).length,sd}}
function streak(){let n=0,w=new Date(wk()+'T00:00');if(stats().m<G())w.setDate(w.getDate()-7);
 while(stats(wk(w)).m>=G()&&n<520){n++;w.setDate(w.getDate()-7)}return n}
const hrz=()=>{const max=220-S.age,r=+S.rest;if(r>0){const h=max-r;return[Math.round(r+h*.4),Math.round(r+h*.59),'여유심박(카보넨) 40–59%']}return[Math.round(max*.64),Math.round(max*.76),'최대심박의 64–76%']};
function applyTheme(){document.documentElement.dataset.theme=S.theme;$('#modeLabel').textContent=S.setup?M[S.mode].icon+' '+M[S.mode].name+(isC()?` · 주 +${S.goalMet} MET-시간 목표`:` · 주 ${S.goalMin}분 목표`):''}
function modal(h){const m=$('#modal');m.innerHTML=`<div class="card">${h}</div>`;m.hidden=false}
const close=()=>{$('#modal').hidden=true};
const SAFE=`<div class="card note"><h2>⚠️ 안전 안내</h2><p>운동 시작 전 담당 의료진과 상의하세요. <b>가슴 통증, 어지러움, 평소와 다른 숨참</b>이 있으면 즉시 멈추세요.</p><p>혈구 수치가 낮을 때(감염·출혈 위험), 손발 저림(말초신경병증, 넘어짐 주의), 장루, 뼈 전이가 있다면 특히 의료진과 운동 종류를 정하세요.</p></div>`;
function setup(step=1,t={}){document.getElementById('nav').hidden=false;
 if(step===1){app.innerHTML=`<div class="card soft"><h2>🌿 이번 주 나의 걸음</h2><div class="ring"><svg width="132" height="132" viewBox="0 0 120 120"><defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6a35c"/><stop offset="1" stop-color="var(--pri)"/></linearGradient></defs><circle cx="60" cy="60" r="52" fill="none" stroke="var(--line)" stroke-width="12"/><circle cx="60" cy="60" r="52" fill="none" stroke="url(#rg)" stroke-width="12" stroke-linecap="round" stroke-dasharray="${C*pct} ${C}" transform="rotate(-90 60 60)"/><text x="60" y="68" text-anchor="middle" font-size="26" font-weight="800" fill="currentColor">${Math.round(pct*100)}%</text></svg>
 <div><div class="big">${st.m}<small>/${g}${isC()?'':'분'}</small></div><div class="mut">${isC()?'MET-시간<br>':''}${left?`앞으로 <b>${left}${u}</b>만 더!`:'목표 달성!'}</div></div></div>
 <p class="cheer">${cheer}</p>
 <div class="mini"><div><span>🚶 운동</span><b>${st.n}/${S.goalSess}회</b><div class="bar"><i style="width:${Math.min(100,st.n/S.goalSess*100)}%"></i></div></div><div><span>💪 근력</span><b>${st.sd}/2일</b><div class="bar"><i style="width:${Math.min(100,st.sd*50)}%"></i></div></div></div>
 ${streak()?`<p class="mut small">🔥 ${streak()}주 연속 달성 중이에요</p>`:''}${isC()?`<details class="small mut"><summary>자세히 보기</summary>중강도 이상 ${st.mins}분 · 평소 ${S.baseMet} + 추가 ${S.goalMet} = 목표 ${g} MET-시간 (MET-시간 = 활동 MET × 시간)</details>`:`<p class="mut small">힘차게 운동한 시간은 2배로 쳐 드려요</p>`}</div>
 <div class="card"><h2>어떤 목적으로 쓰시나요?</h2>${Object.entries(M).map(([k,m])=>`<button class="ghost" data-m="${k}" style="text-align:left">${m.icon} ${m.name}<br><small style="font-weight:400">${m.desc}</small></button>`).join('')}<p class="mut">나중에 설정에서 바꿀 수 있어요.</p></div>`;
  app.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>setup(2,{mode:b.dataset.m}))}
 if(step===2){app.innerHTML=`${M[t.mode].safe?SAFE:''}<div class="card"><h2>몸 정보</h2><label>나이</label><input id="age" type="number" inputmode="numeric" value="${S.age}"><label>안정 시 심박수 (선택, 아침에 앉아서 1분)</label><input id="rest" type="number" inputmode="numeric" placeholder="예: 70"><button id="n">다음</button></div>`;
  $('#n').onclick=()=>{const a=+$('#age').value;if(!(a>=15&&a<=100))return alert('나이를 확인해 주세요');setup(3,{...t,age:a,rest:$('#rest').value})}}
 if(step===3&&t.mode==='crc'){app.innerHTML=`<div class="card"><h2>🎯 평소 운동량 알아보기</h2><p>CHALLENGE 시험은 <b>평소보다 주 10 MET-시간 이상 더</b> 운동하는 것을 목표로 했어요. 빠르게 걷기(약 4 MET) 1시간 = 4 MET-시간이에요.</p>
  <label>지금 일주일에 빠르게 걷기 등 중강도 이상 운동을 몇 분 하시나요?</label><input id="bm" type="number" inputmode="numeric" value="0">
  <h2 style="margin-top:16px">시작 목표</h2><button class="ghost sel" data-g="10">CHALLENGE 목표: 평소보다 주 +10 MET-시간<br><small style="font-weight:400">빠르게 걷기 약 150분 추가 (예: 50분 × 3회)</small></button><button class="ghost" data-g="5">천천히: 주 +5 MET-시간부터<br><small style="font-weight:400">달성하면 매주 +2.5씩 올려 +10까지</small></button><button id="go">시작하기</button></div>`;
  let g=10;app.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>{g=+b.dataset.g;app.querySelectorAll('[data-g]').forEach(x=>x.classList.remove('sel'));b.classList.add('sel')});
  $('#go').onclick=()=>{const bm=Math.max(0,+$('#bm').value||0);Object.assign(S,t,{baseSet:true,needBase:false,baseMet:r1(bm/60*4),goalMet:g,goalMin:Math.round(g/4*60),goalSess:3,setup:true});save();go('home')}}
 else if(step===3){const md=M[t.mode],opts=md.opts;
  app.innerHTML=`<div class="card"><h2>🎯 이번 주 목표를 정해요</h2><p class="mut">${'WHO 2020 권고는 주 150–300분 중강도(또는 75–150분 고강도) + 주 2일 근력운동이에요.'}</p>${opts.map((o,i)=>`<button class="ghost${i===md.def?' sel':''}" data-i="${i}">${o[2]}</button>`).join('')}
  <label>직접 정하기 (분/주)</label><input id="gm" type="number" value="${opts[md.def][0]}"><label>운동 횟수 (회/주)</label><input id="gs" type="number" value="${opts[md.def][1]}"><button id="go">시작하기</button></div>`;
  app.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{const o=opts[b.dataset.i];$('#gm').value=o[0];$('#gs').value=o[1];app.querySelectorAll('[data-i]').forEach(x=>x.classList.remove('sel'));b.classList.add('sel')});
  $('#go').onclick=()=>{Object.assign(S,t,{goalMin:Math.max(10,+$('#gm').value||60),goalSess:Math.max(1,+$('#gs').value||3),setup:true});save();go('home')}}}

function suggest(st){const md=M[S.mode],day=(new Date().getDay()+6)%7,days=7-day,today=ymd(new Date());
 const todayDone=st.ss.some(s=>ymd(new Date(s.date))===today),c=S.cond[today];
 if(S.mode==='crc'&&c==='bad')return'오늘은 쉬어요. 가능하면 집 안에서 5분씩 가볍게 움직이기';
 if(S.mode==='crc'&&c==='tired')return'오늘은 10분 가볍게 걷기 × 1–2번 (나눠서)';
 const left=Math.max(0,G()-st.m);
 if(left<=0)return st.sd<2?'목표 달성! 여유 있으면 근력운동 20분':'목표 달성! 오늘은 가벼운 산책이나 휴식도 좋아요';
 if(st.sd<2&&days<=3-st.sd+1&&!todayDone)return'오늘 근력운동 20분 (밴드·맨몸, 큰 근육 위주)';
 if(isC()){let m=Math.ceil(left*60/4/Math.min(days,4)/5)*5;m=Math.max(15,Math.min(m,md.cap));return`오늘 ${m}분 빠르게 걷기 (약 ${r1(m/60*4)} MET-시간)${m>=20?` · 힘들면 10분씩 ${Math.ceil(m/10)}번 나눠도 돼요`:''}`}
 let m=Math.ceil(left/Math.max(1,Math.min(days,S.mode==='crc'?Math.max(1,S.goalSess-st.n):days))/5)*5;m=Math.max(10,Math.min(m,md.cap));
 return`오늘 ${m}분 빠르게 걷기`}

function nextGoal(ok){if(!ok)return G();if(isC())return S.goalMet<10?r1(S.baseMet+Math.min(10,S.goalMet+2.5)):G();const md=M[S.mode];return S.goalMin<md.top?Math.min(md.top,S.goalMin+md.step):S.goalMin}
function setGoal(v){if(isC()){S.goalMet=Math.max(1,r1(v-S.baseMet));S.goalMin=Math.round(S.goalMet/4*60)}else S.goalMin=v}

function review(){const p=prevWk();if(S.reviewed[p])return'';const st=stats(p);if(!S.sessions.length||!st.ss.length&&!S.sessions.some(s=>ymd(new Date(s.date))<wk()))return'';
 const g=G(),u=U(),ok=st.m>=g,next=nextGoal(ok),low=isC()?r1(Math.max(S.baseMet+2.5,g-2.5)):Math.max(30,g-30);
 return`<div class="card"><h2>📅 지난주 돌아보기</h2><p>지난주 <b>${st.m}${u}</b> / 목표 ${g}${u} ${ok?'— 달성했어요! 👏':'— 아쉽지만 괜찮아요.'}</p>
 <p>${ok?(next>g?`다음 주는 <b>${next}${u}</b>으로 올려볼까요?`:(isC()?'CHALLENGE 목표(평소 +10)를 지키고 있어요. 꾸준히 유지하는 게 핵심이에요.':'충분히 하고 계세요. 이대로 유지해요.')):'이번 주도 같은 목표로 해보거나 조금 낮춰도 좋아요.'}</p>
 ${next>g?`<button data-r="${next}">${next}${u}으로 올리기</button>`:''}<button class="ghost" data-r="${g}">유지하기</button>${!ok&&low<g?`<button class="ghost" data-r="${low}">${low}${u}으로 낮추기</button>`:''}</div>`}

function greet(){const h=new Date().getHours();return h<5?['🌙','늦은 밤이에요','오늘은 푹 쉬고 내일 걸어요.']:h<11?['🌅','좋은 아침이에요','가볍게 몸을 깨워 볼까요?']:h<14?['☀️','점심 잘 챙기셨어요?','식후 산책도 좋아요.']:h<18?['🌤️','오후도 힘내요','잠깐 걸으면 기분이 좋아져요.']:['🌇','오늘 하루 수고했어요','저녁 산책 어때요?']}
function home(){const st=stats(),g=G(),u=U(),pct=Math.min(1,st.m/g),left=r1(Math.max(0,g-st.m)),C=2*Math.PI*52,td=ymd(new Date()),gr=greet();
 const cheer=pct>=1?'이번 주 목표를 다 채웠어요! 🎉':pct>=0.5?'반 넘게 왔어요. 잘하고 있어요 👏':st.m>0?'좋은 출발이에요. 조금씩 쌓아가요 🌱':'이번 주 첫걸음을 함께 시작해요 🌱';
 app.innerHTML=`<section class="hello"><div class="hi-e">${gr[0]}</div><div><h2>${gr[1]}</h2><p>${gr[2]}</p></div></section>
 ${review()}
 <div class="card hero"><span class="tag">💡 오늘의 추천</span><p class="today">${suggest(st)}</p><button id="start" class="cta">${/근력/.test(suggest(st))?'💪 오늘 근력운동 시작해요':/쉬|휴식/.test(suggest(st))?'🍵 가볍게 움직여 볼까요':'👟 오늘 걷기 시작해요'}</button>
 <div class="row two"><button class="ghost" id="crs">🗺️ 코스 지도</button><button class="ghost" id="man">✏️ 기록 추가</button></div></div>
 ${S.mode==='crc'?`<div class="card soft"><h2>오늘 몸은 좀 어떠세요?</h2><div class="row">${[['good','😀','좋아요'],['tired','😮‍💨','피곤해요'],['bad','🤒','안 좋아요']].map(([k,e,l])=>`<button class="mood${S.cond[td]===k?' on':''}" data-c="${k}"><span>${e}</span>${l}</button>`).join('')}</div></div>`:''}
 ${S.needBase&&isC()?`<div class="card note"><h2>평소 운동량을 알려주세요</h2><p>대장암 생존자 모드는 평소보다 MET-시간을 늘리는 게 목표예요. 지금 일주일에 빠르게 걷기 등 중강도 운동을 몇 분 하세요?</p><input id="nb" type="number" inputmode="numeric" value="0"><button id="nbs">저장 (천천히 +5부터 시작)</button></div>`:''}
 ${planCard(st)}
 <div class="card coach"><div class="hi-e">🤖</div><div style="flex:1"><h2>AI 코치와 이야기해요</h2><p class="mut small">“오늘 피곤해”, “1km를 10분에 걷고 싶어”처럼 편하게 물어보세요.</p><button id="ask" class="ghost">코치에게 물어보기</button></div></div>
 ${M[S.mode].safe?'<p class="mut small center">🍵 열, 심한 피로, 어지러움이 있는 날은 쉬어도 괜찮아요. 쉬는 주가 있어도 괜찮아요.</p>':''}`;
 if($('#nbs'))$('#nbs').onclick=()=>{S.baseMet=r1(Math.max(0,+$('#nb').value||0)/60*4);S.goalMet=5;S.goalMin=75;S.baseSet=true;S.needBase=false;save();applyTheme();home()};
 app.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{S.cond[td]=b.dataset.c;save();home()});
 $('#start').onclick=()=>{if(/근력/.test(suggest(st)))T.act='근력운동';go('timer')};$('#ask').onclick=()=>go('coach');$('#crs').onclick=()=>{CR.target=null;go('course')};bindPlan();$('#man').onclick=manual;
 app.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{setGoal(+b.dataset.r);S.reviewed[prevWk()]=1;save();applyTheme();home()});
 const w=wk();if(st.m>=g&&!S.celebrated[w]){S.celebrated[w]=1;save();modal(`<div style="text-align:center;font-size:72px">🎉</div><h2 style="text-align:center">이번 주 목표 달성!</h2><p style="text-align:center">이번 주 목표 ${g}${u}를 채웠어요. 정말 잘하셨어요!</p><button id="cl">고마워요</button>`);$('#cl').onclick=close}}

function rpeUI(v=5){return`<label>얼마나 힘들었나요? <span id="rv"></span></label><input id="rpe" type="range" min="0" max="10" value="${v}"><div class="row mut" style="font-size:15px"><span>0 전혀</span><span style="text-align:center">5–6 중강도</span><span style="text-align:right">10 최대</span></div>`}
function bindRpe(){const f=()=>{const r=+$('#rpe').value;$('#rv').textContent=`${r} · ${r>=7?'고강도 (2배 인정)':r>=5?'✅ 중강도':'가벼움 (목표에 미포함)'}`};$('#rpe').oninput=f;f()}
function saveSess(act,min,rpe,date=new Date()){S.sessions.push({id:Date.now(),date:date.toISOString(),act,min:Math.round(min),rpe});save()}

let T={act:'빠르게 걷기',run:false,acc:0,t0:0,iv:null,next:600};
function el(){return T.acc+(T.run?Date.now()-T.t0:0)}
function timer(){const sec=Math.floor(el()/1000);
 app.innerHTML=`<div class="card"><h2>운동 종류</h2><div class="row" style="flex-wrap:wrap">${ACTS.map(a=>`<button class="${a===T.act?'':'ghost'}" style="flex:1 1 45%" data-a="${a}">${a}</button>`).join('')}</div></div>
 <div class="card"><div class="time" id="tm">${fmt(sec)}</div><div class="row"><button id="ss">${T.run?'일시정지':sec?'계속':'시작'}</button>${sec?'<button class="danger" id="st">끝내기</button>':''}</div>
 <button class="ghost" id="ck">💬 강도 확인 도구</button><p class="mut">10분마다 강도 확인을 물어봐요. 말은 할 수 있지만 노래는 어려운 정도가 중강도예요.</p></div>`;
 app.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{T.act=b.dataset.a;timer()});
 $('#ss').onclick=()=>{if(T.run){T.acc=el();T.run=false;clearInterval(T.iv)}else{T.t0=Date.now();T.run=true;T.iv=setInterval(tick,1000)}timer()};
 if($('#st'))$('#st').onclick=finish;$('#ck').onclick=()=>go('check')}
const fmt=s=>`${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;
function tick(){const s=Math.floor(el()/1000),t=$('#tm');if(t)t.textContent=fmt(s);
 if(s>=T.next&&$('#modal').hidden){T.next+=600;modal(`<h2>💬 강도 확인</h2><p>지금 <b>말은 할 수 있지만 노래는 어렵나요?</b></p><button id="a1">네, 딱 좋아요 (중강도)</button><button class="ghost" id="a2">너무 편해요 → 조금 빠르게</button><button class="ghost" id="a3">말하기도 힘들어요 → 천천히</button>${M[S.mode].safe?'<p class="mut">어지럽거나 가슴이 아프면 바로 멈추세요.</p>':''}`);['a1','a2','a3'].forEach(i=>$('#'+i).onclick=close)}}
function finish(){T.acc=el();T.run=false;clearInterval(T.iv);const min=T.acc/60000;
 modal(`<h2>운동 저장</h2><p>${T.act} · <b>${Math.max(1,Math.round(min))}분</b></p>${rpeUI()}<button id="sv">저장</button><button class="ghost" id="dc">저장하지 않기</button>`);bindRpe();
 const reset=()=>{T={act:T.act,run:false,acc:0,t0:0,iv:null,next:600};close();};
 $('#sv').onclick=()=>{saveSess(T.act,Math.max(1,min),+$('#rpe').value);reset();go('home')};$('#dc').onclick=()=>{if(confirm('기록을 버릴까요?')){reset();timer()}}}
function manual(){const today=ymd(new Date());
 modal(`<h2>직접 기록</h2><label>종류</label><select id="ma">${ACTS.map(a=>`<option>${a}</option>`).join('')}</select><label>시간 (분)</label><input id="mm" type="number" value="20"><label>날짜</label><input id="md" type="date" value="${today}" max="${today}">${rpeUI()}<button id="sv">저장</button><button class="ghost" id="cx">취소</button>`);bindRpe();
 $('#sv').onclick=()=>{const m=+$('#mm').value;if(!(m>0&&m<600))return alert('시간을 확인해 주세요');saveSess($('#ma').value,m,+$('#rpe').value,new Date($('#md').value+'T12:00'));close();go('home')};$('#cx').onclick=close}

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
 prevent:`<div class="card">${DS}<ul><li>목표 선택지 150 / 225 / 300분 (WHO 범위 안에서)</li><li>목표를 달성하면 다음 주 +30분 제안, 300분까지</li><li>오늘의 추천: 남은 분 ÷ 남은 날, 5분 단위, 하루 10–60분</li><li>자각 운동강도 5–6 = 중강도, 7 이상 = 고강도(2배로 인정, WHO의 중강도·고강도 환산 방식)</li></ul></div>`,
 crc:`<div class="card">${DS}<ul><li>평소 운동량은 입력한 주간 중강도 분 × 4 MET로 추정</li><li>주간 목표 = 평소 MET-시간 + 추가 목표(+10). 평소 하던 운동도 포함해 이번 주 중강도 이상 운동을 모두 기록하면 돼요</li><li>활동별 MET 값: 걷기 3, 빠르게 걷기 4, 조깅 7, 자전거·수영 6, 기타 4 (근력운동은 MET-시간에서 제외; 시험이 유산소 운동 목표였기 때문)</li><li>‘천천히’ 시작: +5에서 시작해 달성 시 매주 +2.5, +10까지</li><li>오늘의 추천: 남은 MET-시간을 주 3–4회로 나눠 빠르게 걷기 분으로 환산, 하루 15–60분</li><li>오늘 컨디션 ‘피곤’ = 10분 가볍게 1–2번, ‘안 좋음’ = 휴식 (Campbell 2019의 ‘움직이지 않는 것은 피하되 상태에 맞게 조정’ 권고를 반영)</li><li>추천이 20분 이상이면 10분씩 나눠 해도 되도록 안내</li><li>예전 생존자 모드에서 넘어온 경우 평소 운동량을 묻고 +5부터 시작</li><li>시험의 감독 운동·상담은 앱이 대신할 수 없어요</li></ul></div>`};
function info(){const m=S.mode;
 app.innerHTML=`${M[m].safe?SAFE:''}<div class="card"><h2>${M[m].icon} ${M[m].name} 모드의 근거</h2><p class="mut">${M[m].desc}</p></div>
 ${m==='prevent'?REF.who+REF.wcrf+REF.patel:REF.challenge+REF.campbell}${DESIGN[m]}
 <div class="card"><p class="mut">ColonRun(콜론런)은 운동 습관을 돕는 도구이며 진료를 대신하지 않습니다. 안내 문구는 아직 임상 검토 전입니다.</p></div>`}

function settings(){app.innerHTML=`<div class="card"><h2>설정 <small class="mut" style="font-size:14px;font-weight:400">앱 버전 ${window.APPV||"?"}</small></h2><label>화면</label><select id="th"><option value="auto">시스템 따라가기</option><option value="light">밝게</option><option value="dark">어둡게</option></select>
 <label>모드</label><select id="mo">${Object.entries(M).map(([k,m])=>`<option value="${k}">${m.name}</option>`).join('')}</select>
 <label>주간 목표 (MET-시간, 대장암 모드)</label><input id="gx" type="number" step="0.5" value="${S.goalMet}"><label>평소 운동량 (MET-시간/주, 대장암 모드)</label><input id="bx" type="number" step="0.5" value="${S.baseMet}">
 <label>나이</label><input id="ag" type="number" value="${S.age}"><label>안정 시 심박수 (선택)</label><input id="rs" type="number" value="${S.rest}">
 <label>주간 목표 (분)</label><input id="gm" type="number" value="${S.goalMin}"><label>주간 횟수 (회)</label><input id="gs" type="number" value="${S.goalSess}"><label>나의 빠르게 걷기 속도 (분/km)</label><input id="pc" type="number" step="0.5" value="${S.pace||10}"><button id="sv">저장</button></div>
 <div class="card"><button class="ghost" id="ex">기록 내보내기 (JSON)</button><button class="danger" id="rz">모든 데이터 지우기</button></div>`;
 $('#th').value=S.theme;$('#mo').value=S.mode;
 $('#sv').onclick=()=>{Object.assign(S,{theme:$('#th').value,mode:$('#mo').value,age:+$('#ag').value||S.age,rest:$('#rs').value,goalMin:Math.max(10,+$('#gm').value||S.goalMin),goalSess:Math.max(1,+$('#gs').value||S.goalSess),goalMet:Math.max(1,+$('#gx').value||S.goalMet),baseMet:Math.max(0,+$('#bx').value||0),baseSet:true,needBase:false,pace:Math.min(20,Math.max(5,+$('#pc').value||10))});S.planDays=null;save();applyTheme();alert('저장했어요')};
 $('#ex').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S,null,2)],{type:'application/json'}));a.download='colonrun-'+ymd(new Date())+'.json';a.click()};
 $('#rz').onclick=()=>{if(confirm('모든 기록과 설정을 지울까요? 되돌릴 수 없어요.')){localStorage.removeItem(K);location.reload()}}}

// ===== 주간 계획 (design: 주간 목표를 고른 요일에 똑같이 나눔) =====
const DN=['월','화','수','목','금','토','일'];
const DEFD={1:[2],2:[1,4],3:[0,2,4],4:[0,2,4,6],5:[0,1,2,3,4],6:[0,1,2,3,4,5],7:[0,1,2,3,4,5,6]};
const weekMin=()=>isC()?Math.round(G()/4*60/5)*5:S.goalMin; // crc: MET-시간 → 빠르게 걷기(4 MET) 분
function planDays(){let d=S.planDays;if(!Array.isArray(d)||!d.length){const n=Math.min(7,Math.max(1,S.goalSess||3));d=DEFD[n]}return[...d].sort()}
function sessMin(){return Math.ceil(weekMin()/planDays().length/5)*5}
function dayDone(i){const d=new Date(wk()+'T00:00');d.setDate(d.getDate()+i);const k=ymd(d);return S.sessions.filter(s=>ymd(new Date(s.date))===k&&s.rpe>=5&&s.act!=='근력운동').reduce((a,s)=>a+s.min,0)}
function planCard(){const pd=planDays(),sm=sessMin(),ti=(new Date().getDay()+6)%7,pace=S.pace||10;
 return`<div class="card"><h2>📅 이번 주 계획</h2><p>주 ${weekMin()}분 = <b>${pd.length}일 × ${sm}분</b> 빠르게 걷기${isC()?` <span class="mut">(${G()} MET-시간 환산)</span>`:''}</p>
 <div class="plan">${DN.map((n,i)=>{const on=pd.includes(i),dm=dayDone(i),ok=on?dm>=sm*0.8:dm>0;return`<button class="pd${on?' on':''}${i===ti?' today':''}" data-pd="${i}" aria-label="${n}요일"><b>${n}</b><span>${ok?'✅':on?sm+'분':'·'}</span></button>`}).join('')}</div>
 <p class="mut" style="font-size:15px">요일을 눌러 운동하는 날을 바꿀 수 있어요. 오늘은 ${pd.includes(ti)?`<b>${sm}분 · 약 ${r1(sm/pace)}km</b> (${pace}분/km)`:'계획에 없는 날이에요'}</p></div>`}
function bindPlan(){app.querySelectorAll('[data-pd]').forEach(b=>b.onclick=()=>{const i=+b.dataset.pd;let d=planDays();d=d.includes(i)?d.filter(x=>x!==i):[...d,i];if(!d.length)return;S.planDays=d;S.goalSess=d.length;save();home()})}

// ===== 지도 코스 (Leaflet + OSM, OSRM 도보 경로) =====
const CR={target:null,map:null,start:null,layer:null,seed:0};
function loadLeaflet(){if(window.L)return Promise.resolve();return new Promise((ok,no)=>{const c=document.createElement('link');c.rel='stylesheet';c.href='https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';document.head.appendChild(c);const s=document.createElement('script');s.src='https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';s.onload=ok;s.onerror=()=>no(new Error('지도 라이브러리를 불러오지 못했어요'));document.head.appendChild(s)})}
function defTarget(){const pace=S.pace||10,ti=(new Date().getDay()+6)%7,min=planDays().includes(ti)?sessMin():Math.max(20,sessMin());return{min,km:r1(min/pace),pace}}
function course(){const t=CR.target||(CR.target=defTarget());
 app.innerHTML=`<div class="card"><h2>🗺️ 오늘의 걷기 코스</h2><p id="ci">목표 <b>${t.km}km</b> · ${t.min}분 · ${t.pace}분/km</p>
 <div class="row"><input id="ckm" type="number" step="0.5" min="0.5" max="15" value="${t.km}" aria-label="거리 km"><input id="cmin" type="number" min="5" max="180" value="${t.min}" aria-label="시간 분"></div><div class="row mut" style="font-size:15px"><span>거리 (km)</span><span>시간 (분)</span></div>
 <button id="cgo">이 거리로 코스 만들기</button></div>
 <div id="map" class="map"></div><div class="card"><div id="cch" class="chips"></div><p id="cs" class="big" style="font-size:20px">위치를 찾는 중…</p><button class="ghost" id="crg">🔄 다른 코스</button><button id="cst">이 코스로 운동 시작</button><p class="mut" style="font-size:14px">경로: OSRM(routing.openstreetmap.de) 도보 경로. 지도를 누르면 출발점을 바꿀 수 있어요. 차도·공사 구간은 현장에서 확인하세요.</p></div>`;
 $('#cgo').onclick=()=>{const km=+$('#ckm').value,mn=+$('#cmin').value;if(!(km>=0.3&&km<=20&&mn>=3&&mn<=240))return alert('거리와 시간을 확인해 주세요');CR.target={km,min:mn,pace:r1(mn/km)};CR.seed=0;$('#ci').innerHTML=`목표 <b>${km}km</b> · ${mn}분 · ${r1(mn/km)}분/km`;draw()};
 $('#crg').onclick=()=>{CR.seed++;draw()};$('#cst').onclick=()=>{T.act='빠르게 걷기';go('timer')};
 CR.view=(CR.view||0)+1;const vw=CR.view;
 loadLeaflet().then(()=>{const el=document.getElementById('map');if(!el||vw!==CR.view)return;
  if(CR.map){try{CR.map.remove()}catch(e){}CR.map=null}
  CR.map=L.map(el,{zoomControl:true});L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; OpenStreetMap contributors'}).addTo(CR.map);CR.layer=L.layerGroup().addTo(CR.map);
  const fix=()=>{if(CR.map&&el.isConnected)CR.map.invalidateSize()};requestAnimationFrame(fix);setTimeout(fix,300);setTimeout(fix,1000);
  CR.map.on('click',e=>{CR.start=[e.latlng.lat,e.latlng.lng];CR.seed=0;draw()});
  if(CR.start){CR.map.setView(CR.start,15);draw();return}CR.map.setView([37.5665,126.978],13);
  if(!navigator.geolocation){$('#cs').textContent='위치를 쓸 수 없어요. 지도를 눌러 출발점을 정해 주세요.';return}
  const ok=p=>{if(vw!==CR.view)return;CR.start=[p.coords.latitude,p.coords.longitude];CR.map.setView(CR.start,15);draw()};
  navigator.geolocation.getCurrentPosition(ok,()=>navigator.geolocation.getCurrentPosition(ok,()=>{if(vw===CR.view)$('#cs').textContent='📍 위치를 찾지 못했어요. 지도를 눌러 출발점을 정해 주세요.'},{enableHighAccuracy:false,timeout:10000,maximumAge:300000}),{enableHighAccuracy:true,timeout:8000,maximumAge:60000})
 }).catch(e=>{$('#cs').textContent='⚠️ '+e.message+' 인터넷 연결을 확인하고 다시 열어 주세요.'})}
const OSRM='https://routing.openstreetmap.de/routed-foot/route/v1/foot/';
async function route(pts){const ac=new AbortController(),tm=setTimeout(()=>ac.abort(),7000);try{const r=await fetch(OSRM+pts.map(p=>p[1].toFixed(6)+','+p[0].toFixed(6)).join(';')+'?overview=full&geometries=geojson&continue_straight=true',{signal:ac.signal});if(!r.ok)throw new Error('경로 서버 응답 '+r.status);const j=await r.json();if(!j.routes||!j.routes[0])throw new Error('경로를 찾지 못했어요');return j.routes[0]}finally{clearTimeout(tm)}}
// ---- 코스 품질 점수 (순수 함수: node 테스트 가능) ----
const LQ={
 xy(ll,o){const k=Math.cos(o[0]*Math.PI/180);return ll.map(p=>[(p[1]-o[1])*111320*k,(p[0]-o[0])*111320])},
 len(P){let d=0;for(let i=1;i<P.length;i++)d+=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);return d},
 resample(P,step=10){const o=[P[0]];let acc=0;for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]);let t=step-acc;while(t<=L){o.push([a[0]+(b[0]-a[0])*t/L,a[1]+(b[1]-a[1])*t/L]);t+=step}acc=(acc+L)%step}return o},
 // 겹침: 경로상 60m 이상 떨어진 다른 지점과 15m 안에 붙는 비율 (들락날락·되돌아오기)
 overlap(P){const Q=LQ.resample(P,10),n=Q.length;if(n<3)return 0;let c=0;for(let i=0;i<n;i++){for(let j=0;j<n;j++){if(Math.abs(i-j)<6||n-Math.abs(i-j)<6)continue;if(Math.hypot(Q[i][0]-Q[j][0],Q[i][1]-Q[j][1])<15){c++;break}}}return c/n},
 // 둥근 정도: 4πA/P² (원=1, 왕복선=0)
 round(P){let a=0;for(let i=1;i<P.length;i++)a+=P[i-1][0]*P[i][1]-P[i][0]*P[i-1][1];const L=LQ.len(P);return L?Math.min(1,4*Math.PI*Math.abs(a/2)/(L*L)):0},
 score(ll,o,wantKm){const P=LQ.xy(ll,o),km=LQ.len(P)/1000,err=Math.abs(km-wantKm)/wantKm,ov=LQ.overlap(P),rd=LQ.round(P);return{km,err,ov,rd,s:err*5+ov*3+(1-rd)*1.2}}
};
function loopPts(s,rKm,rot,n=4){const k=Math.cos(s[0]*Math.PI/180),pts=[s],cLat=s[0]+rKm/111.32*Math.cos(rot),cLon=s[1]+rKm/(111.32*k)*Math.sin(rot);
 for(let i=1;i<n;i++){const a=rot+Math.PI+i*2*Math.PI/n;pts.push([cLat+rKm/111.32*Math.cos(a),cLon+rKm/(111.32*k)*Math.sin(a)])}pts.push(s);return pts}
function circleLoop(s,km,rot){const r=km/(2*Math.PI),k=Math.cos(s[0]*Math.PI/180),cLat=s[0]+r/111.32*Math.cos(rot),cLon=s[1]+r/(111.32*k)*Math.sin(rot),out=[];
 for(let i=0;i<=48;i++){const a=rot+Math.PI+i*2*Math.PI/48;out.push([cLat+r/111.32*Math.cos(a),cLon+r/(111.32*k)*Math.sin(a)])}return out}
async function tryLoop(s,r,rot,n,want){try{const rt=await route(loopPts(s,r,rot,n));const ll=rt.geometry.coordinates.map(c=>[c[1],c[0]]);return{ll,r,rot,n,...LQ.score(ll,s,want)}}catch(e){return null}}
const CC=['#0b7a5a','#2563eb','#ea7a12'];
let drawing=0;
async function draw(){if(!CR.start||!CR.map)return;const my=++drawing,t=CR.target,want=t.km,s=CR.start;const cs=$('#cs');cs.textContent='여러 코스를 만들어 비교하는 중… (최대 20초)';$('#cch')&&($('#cch').innerHTML='');
 const base=(CR.seed*0.9+0.3),r0=want/(2*Math.PI)*0.8,jobs=[];
 for(let i=0;i<6;i++)jobs.push(tryLoop(s,r0,base+i*Math.PI/3,i%2?5:4,want));
 let c=(await Promise.all(jobs)).filter(Boolean);if(my!==drawing)return;
 // 거리 맞추기: 상위 후보 반지름 보정 후 재요청
 for(let k=0;k<2&&c.length;k++){c.sort((a,b)=>a.err-b.err+(a.ov-b.ov)*2);const seen=new Set(),top=[];for(const x of c){if(seen.has(x.rot))continue;seen.add(x.rot);if(x.err>0.07&&x.ov<0.25)top.push(x);if(top.length===4)break}if(!top.length)break;const more=(await Promise.all(top.map(x=>tryLoop(s,x.r*Math.max(0.5,Math.min(1.8,want/x.km)),x.rot,x.n,want)))).filter(Boolean);if(my!==drawing)return;c=c.concat(more)}
 c.sort((a,b)=>a.s-b.s);const pick=[];for(const x of c){if(x.err>0.3)continue;if(pick.some(p=>Math.abs(p.rot-x.rot)<0.01))continue;pick.push(x);if(pick.length===3)break}
 for(const x of c){if(pick.length>=3)break;if(x.err<=0.45&&x.ov<0.3&&!pick.includes(x)&&!pick.some(p=>Math.abs(p.rot-x.rot)<0.01))pick.push(x)}
 if(!CR.map)return;CR.layer.clearLayers();
 if(!pick.length){const ll=circleLoop(s,want,base);CR.cands=[{ll,km:want,ov:0,approx:true}]}else CR.cands=pick;
 CR.lines=CR.cands.map((x,i)=>{const pl=L.polyline(x.ll,{color:x.approx?'#b45309':CC[i],weight:4,opacity:.45,dashArray:x.approx?'10 8':null}).addTo(CR.layer);pl.on('click',()=>selC(i));return pl});
 L.circleMarker(s,{radius:9,color:'#fff',weight:3,fillColor:'#b42318',fillOpacity:1}).addTo(CR.layer).bindTooltip('출발·도착');
 const ch=$('#cch');if(ch){ch.innerHTML=CR.cands.map((x,i)=>`<button class="ghost chip cc" data-ci="${i}" style="--c:${x.approx?'#b45309':CC[i]}">${x.approx?'대략 코스':'코스 '+'ABC'[i]} · ${x.km.toFixed(2)}km · 약 ${Math.round(x.km*t.pace)}분</button>`).join('');ch.querySelectorAll('[data-ci]').forEach(b=>b.onclick=()=>selC(+b.dataset.ci))}
 CR.err=!pick.length;selC(0)}
function selC(i){const x=CR.cands&&CR.cands[i];if(!x)return;const t=CR.target;CR.sel=i;
 CR.lines.forEach((pl,j)=>{pl.setStyle({weight:j===i?7:4,opacity:j===i?.95:.35});if(j===i)pl.bringToFront()});
 document.querySelectorAll('#cch .cc').forEach((b,j)=>b.classList.toggle('on',j===i));
 CR.map.invalidateSize();CR.map.fitBounds(CR.lines[i].getBounds(),{padding:[24,24]});
 const est=Math.round(x.km*t.pace);CR.last={km:r1(x.km),min:est};
 $('#cs').innerHTML=x.approx?`🧭 대략 코스 <b>${x.km.toFixed(2)}km</b> · 예상 <b>${est}분</b><br><span class="mut" style="font-size:15px">도보 경로를 찾지 못해 목표 거리만큼의 원을 그렸어요. 실제 길을 따라 비슷하게 돌아 주세요. “다른 코스”로 다시 시도할 수 있어요.</span>`
 :`🚶 코스 ${'ABC'[i]} · 한 바퀴 <b>${x.km.toFixed(2)}km</b> · 예상 <b>${est}분</b><br><span class="mut" style="font-size:15px">목표 ${t.km}km 대비 ${Math.round((x.km/t.km-1)*100)}% · 겹치는 길 ${Math.round(x.ov*100)}%${CR.cands.length>1?' · 선이나 아래 버튼을 눌러 골라 보세요':''}</span>`}

// ===== AI 코치 (Workers AI, /api/coach). 기록은 기기에만, 요청엔 최소 정보만 보냄 =====
let lastAsk=0,CO=null;
function ctx(text){const st=stats(),td=ymd(new Date());return{mode:S.mode,goal:G(),unit:U(),done:st.m,sessionsDone:st.n,strengthDays:st.sd,weekday:(new Date().getDay()+6)%7,plan:{days:planDays(),min:sessMin()},pace:S.pace||10,condition:S.cond[td]||null,
 recent:[...S.sessions].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,5).map(s=>({daysAgo:Math.round((Date.now()-new Date(s.date))/864e5),act:s.act,min:s.min,rpe:s.rpe})),text:String(text||'').slice(0,300)}}
function coach(){app.innerHTML=`<div class="card"><h2>🤖 ColonRun AI 코치</h2><p class="mut">오늘 하고 싶은 운동이나 몸 상태를 편하게 적어 주세요. 기록은 이 기기에만 있고, 질문할 때 이번 주 진행 상황 같은 최소 정보만 보내요.</p>
 <textarea id="cq" rows="3" placeholder="예: 오늘 1km를 10분에 걷고 싶어"></textarea>
 <div class="chips">${['오늘 1km를 10분에 걷고 싶어','오늘 피곤해','오늘 50분 걸을 시간 있어','이번 주 계획 짜줘'].map(x=>`<button class="ghost chip" data-q="${x}">${x}</button>`).join('')}</div>
 <button id="cask">코치에게 묻기</button></div><div id="cout">${CO?coRender(CO):''}</div>`;
 app.querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>{$('#cq').value=b.dataset.q});$('#cask').onclick=ask;bindCo()}
async function ask(){const q=$('#cq').value.trim()||'오늘 뭐 하면 좋을까?';if(Date.now()-lastAsk<8000)return alert('잠시 뒤에 다시 물어봐 주세요');lastAsk=Date.now();
 $('#cout').innerHTML='<div class="card"><p>🤖 생각하는 중…</p></div>';
 try{const r=await fetch('/api/coach',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(ctx(q))});const j=await r.json();if(!r.ok||j.error)throw new Error(j.error||('HTTP '+r.status));CO=j}
 catch(e){CO={fallback:true,why:e.message,today:{activity:'빠르게 걷기',minutes:null},message:suggest(stats())}}
 $('#cout').innerHTML=coRender(CO);bindCo()}
function coRender(c){const t=c.today||{};const pl=c.plan&&Array.isArray(c.plan.days)&&c.plan.days.length?c.plan:null;
 return`<div class="card coach">${c.fallback?`<p class="tag">⚠️ AI 코치에 연결하지 못해 기본 규칙으로 추천해요${c.why?' ('+esc(c.why)+')':''}</p>`:`<p class="tag">🤖 ColonRun AI 코치 · ${esc(c.model||'Workers AI')}</p>`}
 ${t.minutes||t.distanceKm?`<p class="big" style="font-size:24px">${esc(t.activity||'빠르게 걷기')} ${t.minutes?t.minutes+'분':''}${t.distanceKm?' · '+t.distanceKm+'km':''}${t.paceMinPerKm?' · '+t.paceMinPerKm+'분/km':''}</p>`:''}
 <p style="white-space:pre-line">${esc(c.message||'')}</p>${pl?`<p class="mut">이번 주 계획 제안: ${pl.days.map(d=>DN[d]).join('·')} × ${pl.minutes}분</p><button class="ghost" id="cpl">이 계획으로 바꾸기</button>`:''}
 ${c.safety?`<p class="note" style="padding:10px;border-radius:12px">⚠️ ${esc(c.safety)}</p>`:''}${c.sources&&c.sources.length?`<p class="cite">근거: ${c.sources.map(esc).join(', ')}</p>`:''}
 ${t.distanceKm||t.minutes?'<button id="cmap">🗺️ 이 거리로 지도에 코스 그리기</button>':''}<p class="mut" style="font-size:14px">AI 안내는 진료를 대신하지 않아요.</p></div>`}
function bindCo(){const c=CO;if(!c)return;const t=c.today||{};
 if($('#cmap'))$('#cmap').onclick=()=>{const pace=t.paceMinPerKm||S.pace||10;const km=t.distanceKm||r1(t.minutes/pace),min=t.minutes||Math.round(km*pace);CR.target={km,min,pace:r1(min/km)};CR.seed=0;go('course')};
 if($('#cpl'))$('#cpl').onclick=()=>{S.planDays=c.plan.days.filter(d=>d>=0&&d<7);S.goalSess=S.planDays.length;save();alert('계획을 바꿨어요');go('home')}}

const V={home,coach,course,timer,check,history,info,settings};
function go(v){if(!S.setup)return setup();document.getElementById('nav').hidden=false;document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b.dataset.v===v));applyTheme();V[v]();scrollTo(0,0)}
function navTo(v){const m=$('#modal');if(!m.hidden){m.hidden=true;m.innerHTML=''}
 if(!S.setup){const md=M.prevent,o=md.opts[md.def];Object.assign(S,{mode:'prevent',goalMin:o[0],goalSess:o[1],setup:true});save()}
 try{go(v)}catch(err){app.innerHTML='<div class="card note"><h2>화면을 여는 중 문제가 생겼어요</h2><p>'+esc(String(err&&err.message||err))+'</p><button onclick="location.reload()">다시 열기</button></div>'}}
document.querySelectorAll('nav button[data-v]').forEach(b=>b.addEventListener('click',()=>navTo(b.dataset.v)));
document.getElementById('modal').addEventListener('click',e=>{if(e.target.id==='modal'&&!document.querySelector('#modal #a1'))close()});
applyTheme();go('home');
if('serviceWorker'in navigator){const had=!!navigator.serviceWorker.controller;let rl=0;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had&&!rl){rl=1;location.reload()}});navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'}).then(r=>r.update()).catch(()=>{})}
