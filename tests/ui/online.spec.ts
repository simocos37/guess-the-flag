import {test,expect} from '@playwright/test';
test('two independent devices create, join, synchronize, reconnect and finish',async({browser,page,baseURL})=>{
 await page.route('**/online-config.json',route=>route.fulfill({json:{api:'http://127.0.0.1:8787'}}));
 await page.goto('/');await page.locator('#player0').fill('Host');await page.getByRole('button',{name:/Quickie/}).click();await page.getByRole('button',{name:/Online Duel/}).click();
 await page.getByRole('button',{name:/Create private room/}).click();
 await expect(page.locator('.room-code')).toHaveText(/^[A-Z2-9]{8}$/);
 const code=await page.locator('.room-code').innerText();
 await expect(page.locator('.qr-code')).toBeVisible();
 const guestContext=await browser.newContext();const guest=await guestContext.newPage();
 await guest.route('**/online-config.json',route=>route.fulfill({json:{api:'http://127.0.0.1:8787'}}));
 await guest.goto(baseURL!+'/?room='+code);await guest.getByRole('button',{name:'Join room'}).click();
 await expect(guest.locator('.room-code')).toHaveText(code);
 await page.getByRole('button',{name:'I’m ready!'}).click();await guest.getByRole('button',{name:'I’m ready!'}).click();await page.getByRole('button',{name:'Start duel'}).click();
 for(let i=0;i<5;i++){
  await expect(page.locator('.timer-label')).toContainText('FLAG '+(i+1)+'/5');
  await expect(guest.locator('.timer-label')).toContainText('FLAG '+(i+1)+'/5');
  const flag=await page.locator('.flag-stage .flag').getAttribute('class');
  await expect(guest.locator('.flag-stage .flag')).toHaveAttribute('class',flag!);
  if(i===1){await guest.reload();await expect(guest.locator('.flag-stage .flag')).toHaveAttribute('class',flag!);}
  await page.locator('.option').first().click();await expect(page.locator('.option').first()).toBeDisabled();
  await expect(guest.locator('.option').first()).toBeEnabled();
  await guest.locator('.option').first().click();
  await expect(page.locator('.online-rivals').last()).toContainText(/✓|×/);
 }
 await expect(page.locator('.result-hero')).toBeVisible({timeout:10000});
 await expect(guest.locator('.result-hero')).toBeVisible();
 await expect(guest.locator('.review-list button')).toHaveCount(5);
 await page.getByRole('button',{name:/Demand revenge/}).click();await expect(guest.locator('.room-code')).toHaveText(code);
 await guestContext.close();
});
