const {test,expect}=require('@playwright/test');
async function openCourse(page,{gps='success'}={}){
 await page.route('https://oapi.map.naver.com/**',r=>r.abort('connectionrefused'));
 await page.addInitScript(({gps})=>{
  window.mapPoints=[];
  const map={setView(){return this},invalidateSize(){},fitBounds(){},remove(){},on(name,cb){if(name==='click')document.querySelector('#map').addEventListener('click',e=>{const r=e.currentTarget.getBoundingClientRect();cb({latlng:{lat:37.56+(e.clientY-r.top)/100000,lng:126.97+(e.clientX-r.left)/100000}})})}};
  window.L={map:()=>map,tileLayer:()=>({addTo(){}}),layerGroup:()=>({addTo(){return this},clearLayers(){}}),circleMarker:(point)=>({addTo(){return this},bindTooltip(label){window.mapPoints.push({point,label});return this}}),polyline:()=>({addTo(){return this},on(){return this},setStyle(){},bringToFront(){},getBounds(){return []}})};
  Object.defineProperty(navigator,'geolocation',{value:{getCurrentPosition(ok,fail){window.deliverGPS=()=>ok({coords:{latitude:37.5665,longitude:126.978}});if(gps==='denied')fail({code:1});else if(gps==='success')window.deliverGPS()}}});
 },{gps});
 await page.goto('/');await page.locator('[data-m="prevent"]').click();await page.locator('#lv').selectOption('intermediate');await page.locator('#n').click();await page.locator('#go').click();await page.locator('#available').selectOption('20');await page.locator('#crs').click();await expect(page.locator('#cfrom')).toBeEnabled();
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
 const calls=[];await page.route('https://routing.openstreetmap.de/**',r=>{calls.push(Date.now());return r.fulfill({json:{code:'NoRoute',routes:[]}})});await openCourse(page);await page.locator('#cloc').click();await page.locator('#cgo').click();await expect(page.locator('#cs')).toContainText('도보 경로를 찾지 못했어요',{timeout:15000});expect(calls).toHaveLength(6);for(let i=1;i<calls.length;i++)expect(calls[i]-calls[i-1]).toBeGreaterThanOrEqual(1000);await expect(page.locator('#cst')).toBeDisabled();
});

for(const status of [429,503])test(`loop stops after HTTP ${status} and explains the server problem`,async({page})=>{
 let calls=0;await page.route('https://routing.openstreetmap.de/**',r=>{calls++;return r.fulfill({status,body:'unavailable'})});await openCourse(page);await page.locator('#cloc').click();await page.locator('#cgo').click();await expect(page.locator('#cs')).toContainText(status===429?'요청이 많아요':'서버가 요청을 처리하지 못했어요');expect(calls).toBe(1);await expect(page.locator('#cst')).toBeDisabled();
});

test('network connection failure is not described as a bad departure point',async({page})=>{
 await page.route('https://routing.openstreetmap.de/**',r=>r.abort('connectionrefused'));await openCourse(page);await pickBoth(page);await page.locator('#cgo').click();await expect(page.locator('#cs')).toContainText('경로 서버에 연결하지 못했어요');await expect(page.locator('#cs')).not.toContainText('지점을 바꿔');await expect(page.locator('#cst')).toBeDisabled();
});

async function createSavedCourse(page,{name='공원 산책',distance=600}={}){
 await page.route('https://routing.openstreetmap.de/**',r=>r.fulfill({json:routeBody(distance)}));await openCourse(page);await pickBoth(page);await page.locator('#cgo').click();await page.locator('#csave').click();await page.locator('#courseName').fill(name);await page.locator('#courseSaveConfirm').click();await expect(page.locator('#courseNotice')).toContainText('저장했어요');await page.locator('#savedCourseMenu summary').click();
}

test('saved route survives reload and loads with the routing service unavailable',async({page})=>{
 await createSavedCourse(page);const stored=await page.evaluate(()=>JSON.parse(localStorage.getItem('modex.v1')));expect(stored.savedCourses).toHaveLength(1);expect(stored.savedCourses[0].name).toBe('공원 산책');expect(stored.savedCourses[0].separate).toBe(true);expect(stored.goalMin).toBe(150);
 await page.unroute('https://routing.openstreetmap.de/**');let requests=0;await page.route('https://routing.openstreetmap.de/**',r=>{requests++;return r.abort()});await page.reload();await page.locator('nav [data-v="course"]').click();await page.locator('#savedCourseMenu summary').click();await page.locator('[data-load-course]').click();await expect(page.locator('#cs')).toContainText('저장한 코스');await expect(page.locator('#cst')).toBeEnabled();expect(requests).toBe(0);await page.locator('#cst').click();await expect(page.locator('#safeNo')).toBeVisible();
});

test('saved route can be renamed and deleted without changing exercise records',async({page})=>{
 await createSavedCourse(page);await page.locator('[data-rename-course]').click();await page.locator('#courseName').fill('퇴근길');await page.locator('#courseSaveConfirm').click();await expect(page.locator('[data-load-course]')).toContainText('퇴근길');await page.reload();await page.locator('nav [data-v="course"]').click();await page.locator('#savedCourseMenu summary').click();await expect(page.locator('[data-load-course]')).toContainText('퇴근길');page.once('dialog',d=>d.accept());await page.locator('[data-delete-course]').click();await expect(page.locator('[data-load-course]')).toHaveCount(0);expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('modex.v1')).sessions)).toEqual([]);
});

test('saved route names render as text rather than HTML',async({page})=>{
 await createSavedCourse(page,{name:'<img src=x onerror=alert(1)>'});await expect(page.locator('#savedCourseList')).toContainText('<img src=x onerror=alert(1)>');await expect(page.locator('#savedCourseList img')).toHaveCount(0);await page.locator('[data-load-course]').click();await expect(page.locator('#cch img')).toHaveCount(0);await expect(page.locator('#cch')).toContainText('<img src=x onerror=alert(1)>');
});

test('a saved course too long for a tired day cannot start',async({page})=>{
 await createSavedCourse(page,{distance:1800});await page.locator('nav [data-v="home"]').click();await page.locator('[data-c="tired"]').click();await page.locator('#crs').click();await page.locator('#savedCourseMenu summary').click();await page.locator('[data-load-course]').click();await expect(page.locator('#cs')).toContainText('오늘 계획 10분보다 길어요');await expect(page.locator('#cst')).toBeDisabled();
});

test('storage quota failure shows an error and leaves prior state intact',async({page})=>{
 await page.route('https://routing.openstreetmap.de/**',r=>r.fulfill({json:routeBody()}));await openCourse(page);await pickBoth(page);await page.locator('#cgo').click();const before=await page.evaluate(()=>localStorage.getItem('modex.v1'));await page.evaluate(()=>{Storage.prototype.setItem=function(){throw new DOMException('full','QuotaExceededError')}});await page.locator('#csave').click();await page.locator('#courseSaveConfirm').click();await expect(page.locator('#courseSaveError')).toContainText('저장 공간');expect(await page.evaluate(()=>localStorage.getItem('modex.v1'))).toBe(before);await expect(page.locator('[data-load-course]')).toHaveCount(0);
});

test('invalid persisted routes are not offered for loading',async({page})=>{
 await openCourse(page);await page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('modex.v1'));s.savedCourses=[{version:1,id:'bad',name:'broken',ll:[[999,999]]}];localStorage.setItem('modex.v1',JSON.stringify(s))});await page.reload();await page.locator('nav [data-v="course"]').click();await page.locator('#savedCourseMenu summary').click();await expect(page.locator('[data-load-course]')).toHaveCount(0);await expect(page.locator('#savedCourseList')).toContainText('마음에 드는 코스');
});

test('OSRM failure switches to ORS and saved routes retain attribution without another request',async({page})=>{
 let primary=0,backup=0;await page.route('https://routing.openstreetmap.de/**',r=>{primary++;return r.abort('connectionrefused')});await page.route('**/api/route',r=>{backup++;expect(r.request().headers().authorization).toBeUndefined();return r.fulfill({json:{provider:'openrouteservice',...routeBody()}})});
 await openCourse(page);await pickBoth(page);await page.locator('#cgo').click();await expect(page.locator('#cst')).toBeEnabled();await expect(page.locator('#routeSource')).toContainText('openrouteservice.org');expect(primary).toBe(1);expect(backup).toBe(1);await page.locator('#cgo').click();await expect.poll(()=>backup).toBe(2);await expect(page.locator('#cst')).toBeEnabled();expect(primary).toBe(1);
 await page.locator('#csave').click();await page.locator('#courseName').fill('백업 산책');await page.locator('#courseSaveConfirm').click();expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('modex.v1')).savedCourses[0].source)).toBe('openrouteservice');await page.reload();await page.locator('nav [data-v="course"]').click();await page.locator('#savedCourseMenu summary').click();await page.locator('[data-load-course]').click();await expect(page.locator('#routeSource')).toContainText('openrouteservice.org');expect(backup).toBe(2);
});

test('OSRM success and quota errors never call the backup service',async({page})=>{
 let backup=0;await page.route('**/api/route',r=>{backup++;return r.fulfill({status:503,json:{code:'unavailable'}})});await page.route('https://routing.openstreetmap.de/**',r=>r.fulfill({json:routeBody()}));await openCourse(page);await pickBoth(page);await page.locator('#cgo').click();await expect(page.locator('#cst')).toBeEnabled();expect(backup).toBe(0);
 await page.unroute('https://routing.openstreetmap.de/**');await page.route('https://routing.openstreetmap.de/**',r=>r.fulfill({status:429,body:''}));await page.locator('#cgo').click();await expect(page.locator('#cs')).toContainText('요청이 많아요');expect(backup).toBe(0);await expect(page.locator('#cst')).toBeDisabled();
});

test('backup failure or malformed output never produces a startable route',async({page})=>{
 await page.route('https://routing.openstreetmap.de/**',r=>r.abort());await page.route('**/api/route',r=>r.fulfill({json:{provider:'openrouteservice',routes:[{distance:500,geometry:{coordinates:[[0,0],['bad',999]]}}]}}));await openCourse(page);await pickBoth(page);await page.locator('#cgo').click();await expect(page.locator('#cs')).toContainText('백업 경로 정보를 확인하지 못했어요');await expect(page.locator('#cst')).toBeDisabled();await expect(page.locator('#csave')).toBeHidden();
});

test('loop mode offers three distinct courses A/B/C even when roads are longer than planned',async({page})=>{
 test.setTimeout(60000);
 await page.route('https://routing.openstreetmap.de/**',r=>{const pts=new URL(r.request().url()).pathname.split('/').pop().split(';').map(x=>x.split(',').map(Number));const c=pts.reduce((a,p)=>[a[0]+p[0]/pts.length,a[1]+p[1]/pts.length],[0,0]);const ring=[];for(let i=0;i<=40;i++){const a=i/40*2*Math.PI;ring.push([c[0]+0.0022*Math.cos(a),c[1]+0.0028*Math.sin(a)])}return r.fulfill({json:{code:'Ok',routes:[{distance:1500,geometry:{coordinates:ring}}]}})});
 await openCourse(page);await page.locator('#cloc').click();await page.locator('#cgo').click();
 await expect(page.locator('#cch button')).toHaveCount(3,{timeout:40000});await expect(page.locator('#cch button').nth(2)).toContainText('코스 C');await expect(page.locator('#cst')).toBeEnabled();
});
