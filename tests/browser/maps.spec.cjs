const {test,expect}=require('@playwright/test');

test('SDK callback before namespace export still selects Naver without loading fallback',async({page})=>{
 let fallback=0;
 await page.route('https://oapi.map.naver.com/**',r=>r.fulfill({contentType:'application/javascript',body:'window.colonNaverReady();window.naver={maps:{Map:function(){}}};'}));
 await page.route('https://unpkg.com/**',r=>{fallback++;return r.abort()});await page.goto('/');
 expect(await page.evaluate(async()=>(await CourseMaps.load()).provider)).toBe('naver');expect(fallback).toBe(0);
});

test('Naver authentication failure loads the old map provider once',async({page})=>{
 let sdk=0,fallback=0;
 await page.route('https://oapi.map.naver.com/**',r=>{sdk++;return r.fulfill({contentType:'application/javascript',body:'window.navermap_authFailure();'})});
 await page.route('https://unpkg.com/leaflet@1.9.4/dist/leaflet.js',r=>{fallback++;return r.fulfill({contentType:'application/javascript',body:'window.L={testFallback:true};'})});
 await page.goto('/');
 expect(await page.evaluate(async()=>{const [a,b]=await Promise.all([CourseMaps.load(),CourseMaps.load()]);return[a.provider,b.provider,a.api.testFallback]})).toEqual(['osm','osm',true]);
 expect(sdk).toBe(1);expect(fallback).toBe(1);
});

test('Naver timeout uses fallback and a late callback cannot switch the active provider',async({page})=>{
 await page.route('https://oapi.map.naver.com/**',r=>r.fulfill({contentType:'application/javascript',body:'/* SDK callback never arrives */'}));
 await page.addInitScript(()=>{window.L={testFallback:true}});await page.goto('/');await page.clock.install();
 await page.evaluate(()=>{window.mapLoad=CourseMaps.load()});await page.clock.fastForward(10001);
 expect(await page.evaluate(async()=>(await window.mapLoad).provider)).toBe('osm');
 expect(await page.evaluate(async()=>{window.naver={maps:{Map:function(){}}};window.colonNaverReady();return(await CourseMaps.load()).provider})).toBe('osm');
});

test('failure of both map providers keeps point selection and exercise disabled',async({page})=>{
 await page.route('https://oapi.map.naver.com/**',r=>r.abort());await page.route('https://unpkg.com/**',r=>r.abort());
 await page.goto('/');await page.locator('[data-m="prevent"]').click();await page.locator('#lv').selectOption('intermediate');await page.locator('#n').click();await page.locator('#go').click();await page.locator('#crs').click();
 await expect(page.locator('#cs')).toContainText('지도를 불러오지 못했어요');await expect(page.locator('#cfrom')).toBeDisabled();await expect(page.locator('#cgo')).toBeDisabled();await expect(page.locator('#cst')).toBeDisabled();
});
