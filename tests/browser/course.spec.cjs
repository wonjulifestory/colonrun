const {test,expect}=require('@playwright/test');
async function openCourse(page,{gps='success'}={}){
 await page.addInitScript(({gps})=>{
  window.mapPoints=[];
  const map={setView(){return this},invalidateSize(){},fitBounds(){},remove(){},on(name,cb){if(name==='click')document.querySelector('#map').addEventListener('click',e=>{const r=e.currentTarget.getBoundingClientRect();cb({latlng:{lat:37.56+(e.clientY-r.top)/100000,lng:126.97+(e.clientX-r.left)/100000}})})}};
  window.L={map:()=>map,tileLayer:()=>({addTo(){}}),layerGroup:()=>({addTo(){return this},clearLayers(){}}),circleMarker:(point)=>({addTo(){return this},bindTooltip(label){window.mapPoints.push({point,label});return this}}),polyline:()=>({addTo(){return this},on(){return this},setStyle(){},bringToFront(){},getBounds(){return []}})};
  Object.defineProperty(navigator,'geolocation',{value:{getCurrentPosition(ok,fail){window.deliverGPS=()=>ok({coords:{latitude:37.5665,longitude:126.978}});if(gps==='denied')fail({code:1});else if(gps==='success')window.deliverGPS()}}});
 },{gps});
 await page.goto('/');await page.locator('[data-m="prevent"]').click();await page.locator('#n').click();await page.locator('#go').click();await page.locator('#available').selectOption('20');await page.locator('#crs').click();await expect(page.locator('#cfrom')).toBeEnabled();
}
const routeBody=(distance=600)=>({routes:[{distance,geometry:{coordinates:[[126.971,37.561],[126.972,37.562]]}}]});
async function pickBoth(page){await page.locator('#cdifferent').check();await page.locator('#map').click({position:{x:90,y:100}});await expect(page.locator('#pointHint')).toContainText('귀환점을 눌러');await expect(page.locator('#cgo')).toBeDisabled();await page.locator('#map').click({position:{x:210,y:180}})}

test('map selection immediately marks both endpoints and routes through them',async({page})=>{
 let requested;await page.route('https://routing.openstreetmap.de/**',r=>{requested=r.request().url();return r.fulfill({json:routeBody()})});
 await openCourse(page);await expect(page.locator('#pointHint')).toContainText('현재 위치');await pickBoth(page);
 await expect(page.locator('#pointStatus')).toContainText('출발점 선택됨 · ◆ 귀환점 선택됨');const points=await page.evaluate(()=>window.mapPoints);expect(points.some(p=>p.label==='출발')).toBeTruthy();expect(points.some(p=>p.label==='귀환')).toBeTruthy();expect(requested).toBeUndefined();
 await page.locator('#cgo').click();await expect(page.locator('#cs')).toContainText('출발 → 귀환');const selected=['출발','귀환'].map(label=>points.findLast(p=>p.label===label).point);expect(requested).toContain(selected.map(p=>p[1].toFixed(6)+','+p[0].toFixed(6)).join(';'));await expect(page.locator('#cst')).toBeEnabled();
 await page.locator('#cfrom').click();await page.locator('#map').click({position:{x:120,y:130}});await expect(page.locator('#cst')).toBeDisabled();await expect(page.locator('#cch button')).toHaveCount(0);
 await page.locator('#cdifferent').uncheck();await expect(page.locator('#cto')).toBeHidden();await expect(page.locator('#pointStatus')).toContainText('같은 곳으로 귀환');
});

test('GPS denial leaves manual map selection usable',async({page})=>{
 await openCourse(page,{gps:'denied'});await page.locator('#cloc').click();await expect(page.locator('#pointHint')).toContainText('위치 권한');await page.locator('#map').click({position:{x:100,y:120}});await expect(page.locator('#pointStatus')).toContainText('출발점 선택됨');await expect(page.locator('#cgo')).toBeEnabled();
});

test('late GPS cannot overwrite a manually selected departure',async({page})=>{
 await openCourse(page,{gps:'delayed'});await page.locator('#cloc').click();await page.locator('#map').click({position:{x:100,y:120}});const before=await page.evaluate(()=>window.mapPoints.at(-1).point);await page.evaluate(()=>window.deliverGPS());expect(await page.evaluate(()=>window.mapPoints.at(-1).point)).toEqual(before);
});

test('current location can be selected and an end point is required when different',async({page})=>{
 await openCourse(page);await page.locator('#cloc').click();expect(await page.evaluate(()=>window.mapPoints.at(-1).point)).toEqual([37.5665,126.978]);await page.locator('#cdifferent').check();await expect(page.locator('#cgo')).toBeDisabled();await expect(page.locator('#pointHint')).toContainText('두 곳을 모두 표시');
});

test('a route beyond the time limit does not enable exercise start',async({page})=>{
 await page.route('https://routing.openstreetmap.de/**',r=>r.fulfill({json:routeBody(5000)}));await openCourse(page);await pickBoth(page);await page.locator('#cgo').click();await expect(page.locator('#cs')).toContainText('20분을 넘어요');await expect(page.locator('#cst')).toBeDisabled();
});

test('changing endpoints discards a pending route result',async({page})=>{
 let release;await page.route('https://routing.openstreetmap.de/**',async r=>{await new Promise(ok=>release=ok);await r.fulfill({json:routeBody()})});await openCourse(page);await pickBoth(page);await page.locator('#cgo').click();await expect.poll(()=>!!release).toBeTruthy();await page.locator('#cto').click();await page.locator('#map').click({position:{x:140,y:160}});const response=page.waitForResponse(r=>r.url().includes('routing.openstreetmap.de'));release();await response;await expect(page.locator('#cst')).toBeDisabled();await expect(page.locator('#cch button')).toHaveCount(0);
});

test('malformed external route coordinates cannot produce a startable route',async({page})=>{
 await page.route('https://routing.openstreetmap.de/**',r=>r.fulfill({json:{routes:[{distance:500,geometry:{coordinates:[[126.97,37.56],['<img src=x>',999]]}}]}}));await openCourse(page);await pickBoth(page);await page.locator('#cgo').click();await expect(page.locator('#cs')).toContainText('경로 서버의 응답을 확인하지 못했어요');await expect(page.locator('#cst')).toBeDisabled();await expect(page.locator('#cch button')).toHaveCount(0);
});

test('loop requests are serialized with at least one second between starts',async({page})=>{
 const calls=[];await page.route('https://routing.openstreetmap.de/**',r=>{calls.push(Date.now());return r.fulfill({json:{code:'NoRoute',routes:[]}})});await openCourse(page);await page.locator('#cloc').click();await page.locator('#cgo').click();await expect(page.locator('#cs')).toContainText('도보 경로를 찾지 못했어요');expect(calls).toHaveLength(3);for(let i=1;i<calls.length;i++)expect(calls[i]-calls[i-1]).toBeGreaterThanOrEqual(1000);await expect(page.locator('#cst')).toBeDisabled();
});

for(const status of [429,503])test(`loop stops after HTTP ${status} and explains the server problem`,async({page})=>{
 let calls=0;await page.route('https://routing.openstreetmap.de/**',r=>{calls++;return r.fulfill({status,body:'unavailable'})});await openCourse(page);await page.locator('#cloc').click();await page.locator('#cgo').click();await expect(page.locator('#cs')).toContainText(status===429?'요청이 많아요':'서버가 요청을 처리하지 못했어요');expect(calls).toBe(1);await expect(page.locator('#cst')).toBeDisabled();
});

test('network connection failure is not described as a bad departure point',async({page})=>{
 await page.route('https://routing.openstreetmap.de/**',r=>r.abort('connectionrefused'));await openCourse(page);await pickBoth(page);await page.locator('#cgo').click();await expect(page.locator('#cs')).toContainText('경로 서버에 연결하지 못했어요');await expect(page.locator('#cs')).not.toContainText('지점을 바꿔');await expect(page.locator('#cst')).toBeDisabled();
});
