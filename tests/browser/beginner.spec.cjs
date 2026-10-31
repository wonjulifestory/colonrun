const {test,expect}=require('@playwright/test');
// 초급: 코치가 운동을 정하고, 걷기 코스는 현재 위치 기준인지 먼저 묻는다.
async function setupBeginner(page){
 await page.goto('/');await page.locator('[data-m="prevent"]').click();await page.locator('#lv').selectOption('beginner');await page.locator('#n').click();await page.locator('#go').click();
}
test('beginner home shows the coach pick and asks about the course origin once',async({page})=>{
 await setupBeginner(page);
 await expect(page.locator('.today-title')).toContainText('가벼운 걷기');
 await expect(page.locator('.today-title')).toContainText('15분');
 await page.locator('#crs').click();
 await expect(page.locator('#modal')).toBeVisible();
 await expect(page.locator('#modal')).toContainText('현재 위치를 기준으로');
});
test('beginner who declines current location without a saved start is sent to settings',async({page})=>{
 await setupBeginner(page);
 await page.locator('#crs').click();await page.locator('#cn').click();
 await expect(page.locator('#modal')).toContainText('출발지를 정해 주세요');
 await page.locator('#ss2').click();
 await expect(page.locator('#cfh')).toBeVisible();
 await expect(page.locator('#lv')).toHaveValue('beginner');
});
