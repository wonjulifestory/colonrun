const {test,expect}=require('@playwright/test');
async function setup(page,mode='prevent'){
 await page.goto('/');await page.locator(`[data-m="${mode}"]`).click();await page.locator('#lv').selectOption('intermediate');await page.locator('#n').click();await page.locator('#go').click();
}
test('first-time setup, 20-minute guidance, real timer start and persisted record',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('/');
 await expect(page.getByRole('heading',{name:'운동의 목적을 골라주세요'})).toBeVisible();await expect(page.locator('#nav')).toBeHidden();
 await page.locator('[data-m="prevent"]').click();await page.locator('#lv').selectOption('intermediate');await page.locator('#n').click();await page.locator('#go').click();
 await page.locator('#available').selectOption('20');await expect(page.locator('.hero')).toContainText('20분 빠르게 걷기');
 await expect(page.locator('.workout-steps')).toContainText('본 운동 14분');
 const startBox=await page.locator('#start').boundingBox();expect(startBox.y+startBox.height).toBeLessThan(750);
 if(process.env.COLONRUN_QA_DIR)await page.screenshot({path:process.env.COLONRUN_QA_DIR+'/home-v16.png',fullPage:true});
 await page.locator('#start').click();await page.locator('#safeNo').click();await expect(page.locator('#stage')).toContainText('준비');
 if(process.env.COLONRUN_QA_DIR)await page.screenshot({path:process.env.COLONRUN_QA_DIR+'/timer-v16.png',fullPage:true});
 await page.locator('#ss').click();await page.locator('#st').click();await page.locator('#sv').click();
 const state=await page.evaluate(()=>JSON.parse(localStorage.getItem('modex.v1')));expect(state.sessions).toHaveLength(1);expect(state.sessions[0].effortMin).toBe(0);
 await page.reload();expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('modex.v1')).sessions.length)).toBe(1);
 expect(errors).toEqual([]);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
});
test('AI weekly minutes and days persist while the long-term goal stays intact',async({page})=>{
 await setup(page);await page.route('**/api/coach',r=>r.fulfill({json:{disposition:'exercise',today:{activity:'빠르게 걷기',minutes:20,paceMinPerKm:10},plan:{days:[0,2,4],minutes:20},message:'이번 주 3일 20분씩 해요.',sources:['WHO 2020']}}));
 await page.locator('#ask').click();await page.locator('#cq').fill('이번 주 3일 20분');await page.locator('#cask').click();await page.locator('#cpl').click();
 await page.getByText('주간 계획 보기',{exact:true}).click();await expect(page.locator('.plan')).toContainText('20분');
 const state=await page.evaluate(()=>JSON.parse(localStorage.getItem('modex.v1')));expect(state.goalMin).toBe(150);expect(state.weekPlan.minutes).toBe(20);expect(state.weekPlan.days).toEqual([0,2,4]);
 await page.reload();await page.getByText('주간 계획 보기',{exact:true}).click();await expect(page.locator('.plan')).toContainText('20분');
});
test('tired and rest selections agree with start controls in both modes',async({page})=>{
 await setup(page,'crc');await page.locator('[data-c="tired"]').click();await expect(page.locator('.hero')).toContainText('10분 가벼운 걷기');
 await page.locator('[data-c="bad"]').click();await expect(page.locator('#start')).toHaveCount(0);await expect(page.locator('#crs')).toHaveCount(0);
 await page.locator('nav [data-v="course"]').click();await expect(page.getByRole('heading',{name:'오늘은 회복을 먼저'})).toBeVisible();
});
test('AI rest suppresses plan and route even if returned with conflicting numbers',async({page})=>{
 await setup(page);await page.route('**/api/coach',r=>r.fulfill({json:{disposition:'rest',today:{activity:'휴식',minutes:30,distanceKm:3},plan:{days:[0],minutes:30},message:'쉬어 주세요',sources:'bad'}}));
 await page.locator('#ask').click();await page.locator('#cq').fill('오늘 상태 확인');await page.locator('#cask').click();
 await expect(page.locator('#cout')).toContainText('쉬어 주세요');await expect(page.locator('#cstart')).toHaveCount(0);await expect(page.locator('#cmap')).toHaveCount(0);await expect(page.locator('#cpl')).toHaveCount(0);
});
test('unavailable local AI uses a clearly labelled, usable basic plan',async({page})=>{
 await setup(page);await page.locator('#available').selectOption('10');await page.locator('#ask').click();await page.locator('#cq').fill('오늘 운동 알려줘');await page.locator('#cask').click();
 await expect(page.locator('#cout')).toContainText('기본 계획 · AI 연결 없이 안내');await expect(page.locator('#cout')).toContainText('10분');
});
test('manual record rejects empty date and strength is excluded from aerobic credit',async({page})=>{
 await setup(page);await page.locator('#man').click();await page.locator('#md').fill('');
 page.once('dialog',d=>d.accept());await page.locator('#sv').click();await expect(page.locator('#modal')).toBeVisible();
 await page.locator('#md').fill('2026-01-01');await page.locator('#ma').selectOption('근력운동');await page.locator('#sv').click();
 await page.locator('nav [data-v="history"]').click();await expect(page.locator('.li')).toContainText('인정 0분');
});
test('AI display escapes markup and unsupported sources',async({page})=>{
 await setup(page);await page.route('**/api/coach',r=>r.fulfill({json:{disposition:'exercise',today:{activity:'걷기',minutes:10},message:'<img src=x onerror="window.compromised=1">',sources:['<script>','WHO 2020']}}));
 await page.locator('#ask').click();await page.locator('#cq').fill('안내');await page.locator('#cask').click();await expect(page.locator('#cout')).toContainText('<img');
 expect(await page.evaluate(()=>window.compromised)).toBeUndefined();await expect(page.locator('#cout img')).toHaveCount(0);
});
test('navigating away while an AI request is pending does not break the new screen',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));await setup(page);
 let finish;await page.route('**/api/coach',async r=>{await new Promise(ok=>finish=ok);await r.fulfill({status:503,json:{error:'unavailable'}})});
 await page.locator('#ask').click();await page.locator('#cq').fill('운동 알려줘');await page.locator('#cask').click();
 await expect.poll(()=>!!finish).toBeTruthy();await page.locator('nav [data-v="home"]').click();finish();await expect(page.locator('#start')).toBeVisible();expect(errors).toEqual([]);
});
test('existing v15 records survive the new setup and accounting changes',async({page})=>{
 await page.addInitScript(()=>{if(!localStorage.getItem('modex.v1'))localStorage.setItem('modex.v1',JSON.stringify({setup:true,mode:'prevent',age:60,goalMin:150,goalSess:3,baseMet:0,goalMet:10,theme:'auto',cond:{},reviewed:{},celebrated:{},sessions:[{id:1,date:'2026-01-01T12:00:00.000Z',act:'빠르게 걷기',min:20,rpe:5}]}))});
 await page.goto('/');await page.locator('nav [data-v="history"]').click();await expect(page.locator('.li')).toContainText('인정 20분');
 await page.reload();expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('modex.v1')).sessions[0].min)).toBe(20);
});
test('route failure does not draw an invented loop or allow a route start',async({page})=>{
 await page.addInitScript(()=>{
  const map={setView(){return this},invalidateSize(){},on(){},remove(){}};
  window.L={map:()=>map,tileLayer:()=>({addTo(){}}),layerGroup:()=>({addTo(){return this},clearLayers(){}}),circleMarker:()=>({addTo(){return this},bindTooltip(){return this}}),polyline(){throw new Error('Unexpected invented route')}};
  Object.defineProperty(navigator,'geolocation',{value:{getCurrentPosition(cb){cb({coords:{latitude:37.5665,longitude:126.978}})}}});
 });
 await page.route('https://routing.openstreetmap.de/**',r=>r.fulfill({status:503,body:'unavailable'}));
 await setup(page);await page.locator('#crs').click();await page.locator('#cloc').click();await page.locator('#cgo').click();await expect(page.locator('#cs')).toContainText('경로 서버가 요청을 처리하지 못했어요');await expect(page.locator('#cst')).toBeDisabled();await expect(page.locator('#cch button')).toHaveCount(0);
});
test('service worker controller changes do not reload an active workout',async({browser})=>{
 const context=await browser.newContext({serviceWorkers:'allow',viewport:{width:390,height:844}});
 const page=await context.newPage();await setup(page);
 await page.evaluate(async()=>{await navigator.serviceWorker.ready;if(!navigator.serviceWorker.controller)await new Promise(resolve=>navigator.serviceWorker.addEventListener('controllerchange',resolve,{once:true}))});
 await page.reload();await page.locator('#start').click();await page.locator('#safeNo').click();
 const changed=page.waitForEvent('framenavigated',{timeout:700}).then(()=>true,()=>false);
 await page.evaluate(()=>navigator.serviceWorker.dispatchEvent(new Event('controllerchange')));
 expect(await changed).toBe(false);await expect(page.locator('#ss')).toHaveText('일시정지');
 await context.close();
});
