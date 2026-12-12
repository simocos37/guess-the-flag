import { test, expect } from '@playwright/test';
import { createHash } from 'node:crypto';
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
 await expect(page.locator('.podium-place')).toHaveCount(2);
 await expect(page.locator('.award-card')).toHaveCount(2);
 await expect(page.locator('.review-list button')).toHaveCount(5);
 await page.locator('.review-tabs button').nth(1).click();
 await page.locator('.review-list button').nth(1).click();
 await expect(page.locator('.marker:not(.wrong-marker)')).toBeVisible();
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
test('solo typing, aliases, streak, personal best, atlas controls and persistence',async({page})=>{
 await page.clock.install();
 await page.goto('/');
 await page.getByRole('button',{name:/Solo training/}).click();
 await expect(page.locator('#player1')).toHaveCount(0);
 await page.getByRole('button',{name:/Quickie/}).click();
 await page.getByRole('button',{name:/Type it/}).click();
 await page.getByRole('button',{name:/Let the flag wars begin/}).click();
 await page.getByRole('button',{name:/I was born ready/}).click();
 for(let i=0;i<5;i++){
  const cls=await page.locator('.flag-stage .flag').getAttribute('class');
  const code=cls!.match(/fi-([a-z]{2})\b/)![1].toUpperCase();
  const overrides:Record<string,string>={CG:'Republic of the Congo',CD:'DR Congo',PS:'Palestine',VA:'Vatican City',KR:'South Korea',KP:'North Korea'};
  const name=overrides[code]??new Intl.DisplayNames(['en'],{type:'region'}).of(code)!;
  await page.locator('#typed-answer').fill(i===4?'Not a country':name);
  await page.getByRole('button',{name:'Lock in'}).click();
  if(i<4)await expect(page.locator('.feedback .good')).toBeVisible();
  else await expect(page.locator('.feedback .bad')).toBeVisible();
  if(i===2)await expect(page.locator('.streak-pill')).toHaveText('🔥 ×3');
  await page.clock.runFor(1000);
 }
 await expect(page.getByRole('heading',{name:'New personal best!'})).toBeVisible();
 await expect(page.locator('.score-card')).toHaveCount(1);
 await expect(page.locator('.podium-place')).toHaveCount(1);
 await expect(page.locator('.award-card')).toContainText('Swallowed an atlas');
 await expect(page.locator('.big-score')).toContainText('4');
 await expect(page.locator('.review-list')).toContainText('Not a country');
 await expect(page.locator('.geo-facts')).toContainText('Capital');
 await page.getByRole('button',{name:'World',exact:true}).click();
 await expect(page.locator('.map svg')).toHaveAttribute('viewBox','0 0 720 366');
 await page.getByRole('button',{name:'Zoom in'}).click();
 await expect(page.locator('.map svg')).not.toHaveAttribute('viewBox','0 0 720 366');
 await page.getByRole('button',{name:'Locate',exact:true}).click();
 await expect(page.locator('.marker:not(.wrong-marker)')).toBeVisible();
 await page.reload();
 await expect(page.locator('.record')).toContainText('4/5');
 await expect(page.getByRole('button',{name:/Type it/})).toHaveAttribute('aria-pressed','true');
});
test('wrong multiple-choice answer compares locations',async({page})=>{
 await page.clock.install();await page.goto('/');
 await page.getByRole('button',{name:/Quickie/}).click();
 await page.getByRole('button',{name:/Let the flag wars begin/}).click();
 for(let p=0;p<2;p++){await page.getByRole('button',{name:/I was born ready/}).click();
  for(let i=0;i<5;i++){const code=(await page.locator('.flag-stage .flag').getAttribute('class'))!.match(/fi-([a-z]{2})\b/)![1].toUpperCase();const correct=new Intl.DisplayNames(['en'],{type:'region'}).of(code);const opts=page.locator('.option');let pick=0;if((await opts.first().innerText()).includes(correct??''))pick=1;await opts.nth(pick).click();await page.clock.runFor(1000);}
 }
 const wrong=page.locator('.review-list button').filter({hasText:'You chose:'}).first();
 await expect(wrong).toBeVisible();await wrong.click();await expect(page.locator('.map .wrong-marker.marker')).toBeVisible();
});

test('approved arcade remix uses new URL and one persistent master audio control',async({page})=>{
 await page.goto('/');
 const href=await page.locator('link[rel=icon]').getAttribute('href');
 expect((await page.request.get(new URL(href!,page.url()).href)).ok()).toBe(true);
 await expect(page.locator('.brand-logo')).toBeVisible();
 const mp3=await page.request.get(new URL('soundtrack-f073edaa.mp3',page.url()).href);
 expect(mp3.ok()).toBe(true);
 const bytes=await mp3.body();
 expect(bytes.length).toBe(573740);
 expect(createHash('sha256').update(bytes).digest('hex')).toBe('f073edaaa478f2b7a5bcad106b877a3b267a1fa84ae12140d192d390f07bf3bc');
 await expect(page.locator('.top-actions .icon-button')).toHaveCount(1);
 await expect(page.locator('#music-volume, #music-file, .music-menu')).toHaveCount(0);
 await page.getByRole('button',{name:/Quickie/}).click();
 await expect.poll(()=>page.locator('audio').evaluate(a=>{const el=a as HTMLAudioElement;return el.loop&&!el.paused&&el.currentSrc.endsWith('/soundtrack-f073edaa.mp3')&&el.volume===1})).toBe(true);
 await page.getByRole('button',{name:'Mute audio'}).click();
 await expect.poll(()=>page.locator('audio').evaluate(a=>(a as HTMLAudioElement).paused)).toBe(true);
 await page.reload();
 await page.getByRole('button',{name:/Quickie/}).click();
 await expect.poll(()=>page.locator('audio').evaluate(a=>(a as HTMLAudioElement).paused)).toBe(true);
 await expect(page.getByRole('button',{name:'Enable audio'})).toBeVisible();
 await page.getByRole('button',{name:'Enable audio'}).click();
 await expect.poll(()=>page.locator('audio').evaluate(a=>!(a as HTMLAudioElement).paused)).toBe(true);
 await page.getByRole('button',{name:'IT',exact:true}).click();
 await expect(page.getByRole('button',{name:'Disattiva audio'})).toBeVisible();
});
