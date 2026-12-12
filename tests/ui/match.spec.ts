import { test, expect } from '@playwright/test';
test('complete a two-player match, map review, rematch and reload',async({page})=>{
 await page.goto('/');
 await expect(page.getByRole('heading',{name:'One planet. Two big egos.'})).toBeVisible();
 await page.locator('#player0').fill('Alex');
 await page.locator('#player1').fill('Sam');
 await page.getByRole('button',{name:/Quickie/}).click();
 await page.getByRole('button',{name:/Let the flag wars begin/}).click();
 const codes:string[]=[];
 for(let turn=0;turn<2;turn++){
   await expect(page.getByRole('heading',{name:new RegExp(turn===0?'Alex':'Sam')})).toBeVisible();
   await page.getByRole('button',{name:/I was born ready/}).click();
   for(let i=0;i<5;i++){
     await expect(page.locator('.turn-info small')).toHaveText(new RegExp('FLAG '+(i+1)+' / 5'));
     const flag=page.locator('.flag-stage .flag');
     await expect(flag).toBeVisible();
     const cls=await flag.getAttribute('class');codes.push(cls??'');
     await expect(page.locator('.option')).toHaveCount(4);
     await page.locator('.option').first().click();
     await expect(page.locator('.option.right')).toHaveCount(1);
     await page.getByRole('button',{name:'Next →'}).click();
   }
 }
 expect(new Set(codes).size).toBe(10);
 await expect(page.locator('.result-hero')).toBeVisible();
 await expect(page.locator('.review-list button')).toHaveCount(5);
 await page.locator('.review-tabs button').nth(1).click();
 await page.locator('.review-list button').nth(1).click();
 await expect(page.locator('.marker')).toBeVisible();
 await expect(page.locator('.map-label strong')).not.toBeEmpty();
 await page.getByRole('button',{name:'Revenge match'}).click();
 await page.getByRole('button',{name:/I was born ready/}).click();
 const newCode=await page.locator('.flag-stage .flag').getAttribute('class');
 expect(codes).not.toContain(newCode);
 await page.reload();
 await expect(page.locator('#player0')).toHaveValue('Alex');
 await expect(page.getByText('Previous battles')).toBeVisible();
 await page.getByRole('button',{name:'IT',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Un pianeta. Due grandi ego.'})).toBeVisible();
 expect(await page.locator('html').getAttribute('lang')).toBe('it');
 const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);
 expect(overflow).toBe(false);
});
test('timeout records no selection and prevents late answers',async({page})=>{
 await page.clock.install();
 await page.goto('/');
 await page.getByRole('button',{name:/Quickie/}).click();
 await page.getByRole('button',{name:/Let the flag wars begin/}).click();
 await page.getByRole('button',{name:/I was born ready/}).click();
 await page.clock.runFor(15000);
 await expect(page.locator('.feedback')).toContainText('Time’s up!');
 await expect(page.locator('.option:disabled')).toHaveCount(4);
 await expect(page.locator('.game-bottom')).toContainText('0 / 5');
 await page.clock.runFor(1000);
 await expect(page.locator('.turn-info small')).toHaveText('FLAG 2 / 5');
});