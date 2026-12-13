import {test,expect} from '@playwright/test';
import {countries,countryName} from '../../src/countries';
test('two independent devices create, join, synchronize, reconnect and finish',async({browser,page,baseURL})=>{
 const reports:Record<string,unknown>[]=[];const observe=(p:typeof page)=>p.on('request',req=>{if(req.url().endsWith('/analytics')&&req.method()==='POST')reports.push(req.postDataJSON())});observe(page);
 await page.route('**/online-config.json',route=>route.fulfill({json:{api:'http://127.0.0.1:8787'}}));
 await page.goto('/');await page.getByRole('button',{name:'Allow analytics'}).click();await page.locator('#player0').fill('Host');await page.getByRole('button',{name:/Quickie/}).click();await page.getByRole('button',{name:/Online Duel/}).click();
 await page.getByRole('button',{name:/Create private room/}).click();
 await expect(page.locator('.room-code')).toHaveText(/^[A-Z2-9]{8}$/);
 const code=await page.locator('.room-code').innerText();
 await expect(page.locator('.qr-code')).toBeVisible();
 const guestContext=await browser.newContext();const guest=await guestContext.newPage();
 await guest.route('**/online-config.json',route=>route.fulfill({json:{api:'http://127.0.0.1:8787'}}));
 observe(guest);await guest.goto(baseURL!+'/?room='+code);await guest.getByRole('button',{name:'Allow analytics'}).click();await guest.getByRole('button',{name:'Join room'}).click();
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
 await expect.poll(()=>reports.filter(r=>r.event==='game_complete').length).toBe(2);
 const games=reports.filter(r=>r.event==='game_start'||r.event==='game_complete');expect(new Set(games.map(r=>r.matchId)).size).toBe(1);expect(games.every(r=>r.mode==='online'&&r.format==='choice')).toBe(true);
 await page.getByRole('button',{name:/Demand revenge/}).click();await expect(guest.locator('.room-code')).toHaveText(code);
 await guestContext.close();
});

test('four phones share rounds, reject fifth player, reveal only after all answer and rank everyone',async({browser,page,baseURL})=>{
 const contexts=[];const pages=[page];
 try{
  await page.route('**/online-config.json',route=>route.fulfill({json:{api:'http://127.0.0.1:8787'}}));
  await page.goto('/');await page.locator('#player0').fill('Host');await page.getByRole('button',{name:/Quickie/}).click();await page.getByRole('button',{name:/Online Duel/}).click();
  await page.getByRole('button',{name:/Create private room/}).click();await expect(page.locator('.room-code')).toBeVisible();
  const code=await page.locator('.room-code').innerText();
  for(let i=1;i<=4;i++){
   const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});contexts.push(ctx);const p=await ctx.newPage();
   await p.route('**/online-config.json',route=>route.fulfill({json:{api:'http://127.0.0.1:8787'}}));
   await p.goto(baseURL!+'/?room='+code);await p.locator('#online-name').fill('Player '+(i+1));await p.getByRole('button',{name:'Join room'}).click();
   if(i===4){await expect(p.getByRole('alert')).toContainText('Room is full');break}
   await expect(p.locator('.room-code')).toHaveText(code);pages.push(p);
  }
  await expect(page.locator('.room-capacity')).toContainText('4/4');
  await Promise.all(pages.map(p=>p.getByRole('button',{name:'I’m ready!'}).click()));
  await page.getByRole('button',{name:'Start duel'}).click();
  for(let i=0;i<5;i++){
   await Promise.all(pages.map(p=>expect(p.locator('.timer-label')).toContainText('FLAG '+(i+1)+'/5')));
   const flag=await page.locator('.flag-stage .flag').getAttribute('class');
   await Promise.all(pages.map(p=>expect(p.locator('.flag-stage .flag')).toHaveAttribute('class',flag!)));
   if(i===1){await pages[3].reload();await expect(pages[3].locator('.flag-stage .flag')).toHaveAttribute('class',flag!);}
   const code=flag!.match(/fi-([a-z]{2})\b/)![1].toUpperCase();
   const overrides:Record<string,string>={CG:'Republic of the Congo',CD:'DR Congo',PS:'Palestine',VA:'Vatican City',KR:'South Korea',KP:'North Korea'};
   const name=overrides[code]??new Intl.DisplayNames(['en'],{type:'region'}).of(code)!;
   for(let j=0;j<3;j++){const opts=pages[j].locator('.option');const texts=await opts.locator('span:last-child').allTextContents();const wrong=texts.findIndex(t=>t!==name);await opts.nth(wrong).click();}
   await expect(page.locator('.option').first()).toBeDisabled();await expect(pages[3].locator('.option').first()).toBeEnabled();
   await expect(page.locator('.online-rivals')).toHaveCount(1);
   await pages[3].locator('.option').filter({has:pages[3].getByText(name,{exact:true})}).click();
   await expect(page.locator('.online-rivals')).toHaveCount(2);
  }
  for(const p of pages){
   await expect(p.locator('.result-hero h1')).toHaveText('Player 4 wins!',{timeout:10000});
   await expect(p.locator('.podium-place')).toHaveCount(4);await expect(p.locator('.award-card')).toHaveCount(4);
   await expect(p.locator('.podium-place').first()).toContainText('Player 4');
   await expect(p.locator('.podium-place').first()).toContainText('5/5');
   await expect(p.locator('.podium-plinth')).toHaveText(['1','2','2','2']);
  }
  await page.getByRole('button',{name:/Demand revenge/}).click();await expect(pages[3].locator('.room-capacity')).toContainText('4/4');
 }finally{await Promise.all(contexts.map(c=>c.close()))}
});

test('host selects written answers online and guests inherit mode and synchronized scoring',async({browser,page,baseURL})=>{
 const guestContext=await browser.newContext();
 try{
  const guest=await guestContext.newPage();
  for(const p of [page,guest])await p.route('**/online-config.json',route=>route.fulfill({json:{api:'http://127.0.0.1:8787'}}));
  await page.goto('/');await page.locator('#player0').fill('Writer');await page.getByRole('button',{name:/Quickie/}).click();await page.getByRole('button',{name:/Online Duel/}).click();
  const picker=page.getByRole('group',{name:'Answer style for new room'});
  await picker.getByRole('button',{name:/Type it/}).click();
  await expect(picker.getByRole('button',{name:/Type it/})).toHaveAttribute('aria-pressed','true');
  await page.getByRole('button',{name:/Create private room/}).click();await expect(page.locator('.room-code')).toBeVisible();
  const code=await page.locator('.room-code').innerText();await expect(page.getByText('5 flags · Typed answers')).toBeVisible();
  await guest.goto(baseURL!+'/?room='+code);await guest.locator('#online-name').fill('Guest');await guest.getByRole('button',{name:'Join room'}).click();await expect(guest.getByText('5 flags · Typed answers')).toBeVisible();
  await page.getByRole('button',{name:'I’m ready!'}).click();await guest.getByRole('button',{name:'I’m ready!'}).click();await page.getByRole('button',{name:'Start duel'}).click();
  for(let i=0;i<5;i++){
   await expect(page.locator('.timer-label')).toContainText('FLAG '+(i+1)+'/5');await expect(guest.locator('.timer-label')).toContainText('FLAG '+(i+1)+'/5');
   const flag=await page.locator('.flag-stage .flag').getAttribute('class');await expect(guest.locator('.flag-stage .flag')).toHaveAttribute('class',flag!);
   const country=countries.find(c=>c.code===flag!.match(/fi-([a-z]{2})\b/)![1].toUpperCase())!;
   await expect(page.locator('.option')).toHaveCount(0);await expect(guest.locator('.option')).toHaveCount(0);
   await page.getByRole('textbox',{name:'Country name'}).fill('  '+countryName(country,'en').toUpperCase()+'  ');await page.getByRole('button',{name:'Lock in'}).click();
   await expect(page.getByRole('textbox',{name:'Country name'})).toBeDisabled();
   await expect(guest.getByRole('textbox',{name:'Country name'})).toBeEnabled();
   await guest.getByRole('textbox',{name:'Country name'}).fill(i===4?'Not a country':countryName(country,'it'));await guest.getByRole('button',{name:'Lock in'}).click();
   await expect(page.locator('.online-rivals')).toHaveCount(2);
  }
  await expect(page.locator('.result-hero h1')).toHaveText('Writer wins!',{timeout:10000});
  await expect(guest.locator('.result-hero h1')).toHaveText('Writer wins!');await expect(page.locator('.podium-place').first()).toContainText('5/5');
  await expect(page.locator('.podium-place').last()).toContainText('4/5');
 }finally{await guestContext.close()}
});

test('TV display is a read-only screen, not a player, and phones control synchronized text rounds',async({browser,page,baseURL})=>{
 const contexts=[];const reports:Record<string,unknown>[]=[];
 const observe=(p:typeof page)=>p.on('request',req=>{if(req.url().endsWith('/analytics')&&req.method()==='POST')reports.push(req.postDataJSON())});
 observe(page);
 try{
  await page.route('**/online-config.json',route=>route.fulfill({json:{api:'http://127.0.0.1:8787'}}));
  await page.goto('/?tv=1');await page.getByRole('button',{name:'Privacy & analytics'}).click();await page.getByRole('button',{name:'Allow analytics'}).click();
  await page.getByRole('group',{name:'Number of flags'}).getByRole('button',{name:'5',exact:true}).click();
  await page.getByRole('group',{name:'TV answer style'}).getByRole('button',{name:/Type it/}).click();
  await page.getByRole('button',{name:/Create TV room/}).click();
  await expect(page.getByText('0/4 players joined')).toBeVisible();
  const code=await page.locator('.room-code').innerText();
  await expect(page.locator('.tv-qr')).toBeVisible();
  const link=await page.getByRole('textbox',{name:'Invitation link'}).inputValue();
  expect(new URL(link).searchParams.get('room')).toBe(code);expect(new URL(link).searchParams.has('tv')).toBe(false);
  const phones=[];
  for(const name of ['Host','Guest']){
   const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});contexts.push(ctx);
   const p=await ctx.newPage();await p.route('**/online-config.json',route=>route.fulfill({json:{api:'http://127.0.0.1:8787'}}));
   observe(p);await p.goto(link);await p.getByRole('button',{name:'Allow analytics'}).click();await p.locator('#online-name').fill(name);await p.getByRole('button',{name:'Join room'}).click();await expect(p.locator('.room-code')).toHaveText(code);phones.push(p);
  }
  await expect(page.getByText('2/4 players joined')).toBeVisible();
  await expect(page.getByRole('button',{name:'I’m ready!'})).toHaveCount(0);await expect(page.getByRole('button',{name:'Start duel'})).toHaveCount(0);
  await expect(phones[0].getByRole('button',{name:'Start duel'})).toBeVisible();await expect(phones[1].getByRole('button',{name:'Start duel'})).toHaveCount(0);
  await Promise.all(phones.map(p=>p.getByRole('button',{name:'I’m ready!'}).click()));await phones[0].getByRole('button',{name:'Start duel'}).click();
  for(let i=0;i<5;i++){
   await expect(page.locator('.timer-label')).toContainText('FLAG '+(i+1)+'/5');
   await Promise.all(phones.map(p=>expect(p.locator('.timer-label')).toContainText('FLAG '+(i+1)+'/5')));
   await Promise.all(phones.map(p=>expect(p.locator('.flag-stage .flag')).toHaveCount(0)));
   await expect(phones[0].getByRole('status')).toContainText('Look at the TV!');
   const flag=await page.locator('.tv-flag').getAttribute('class');
   const code=flag!.match(/fi-([a-z]{2})\b/)![1];
   const country=countries.find(c=>c.code===code.toUpperCase())!;
   await expect(page.locator('.tv-flag')).toHaveClass(new RegExp('fi-'+code+'\\b'));
   if(i===1){await page.reload();await expect(page.locator('.tv-flag')).toHaveClass(new RegExp('fi-'+code+'\\b'))}
   await expect(page.getByRole('textbox',{name:'Country name'})).toHaveCount(0);
   await phones[0].getByRole('textbox',{name:'Country name'}).fill(countryName(country,'en'));await phones[0].getByRole('button',{name:'Lock in'}).click();
   await expect(phones[0].getByRole('status')).toContainText('Answer locked in!');
   await expect(page.locator('.tv-scoreboard .tv-locked')).toHaveCount(1);
   await expect(page.locator('.tv-scoreboard')).toContainText('Locked in');
   await phones[1].getByRole('textbox',{name:'Country name'}).fill(i===4?'Not a country':countryName(country,'it'));await phones[1].getByRole('button',{name:'Lock in'}).click();
   await expect(page.locator('.tv-flag-stage h2')).toHaveText(countryName(country,'en'));
   await expect(page.locator('.tv-scoreboard .tv-correct')).toHaveCount(i===4?1:2);
   await expect(page.locator('.tv-scoreboard .tv-wrong')).toHaveCount(i===4?1:0);
   await expect(phones[0].getByRole('status')).toContainText('Correct!');
  }
  await expect(page.locator('.result-hero h1')).toHaveText('Host wins!',{timeout:10000});
  await expect(page.locator('.podium-place')).toHaveCount(2);
  await expect.poll(()=>reports.filter(r=>r.event==='game_complete').length).toBe(3);
  const starts=reports.filter(r=>r.event==='game_start'),ends=reports.filter(r=>r.event==='game_complete');
  expect(starts.length).toBeGreaterThanOrEqual(3);expect(new Set([...starts,...ends].map(r=>r.matchId)).size).toBe(1);
  expect(ends.every(r=>r.mode==='tv'&&r.format==='text'&&r.length===5&&typeof r.completedAt==='number')).toBe(true);
  await expect(phones[0].locator('.review-list .fi')).toHaveCount(0);
  await expect(page.locator('.podium-place').first()).toContainText('5/5');
  await phones[0].getByRole('button',{name:/Demand revenge/}).click();await expect(page.getByText('2/4 players joined')).toBeVisible();
 }finally{await Promise.all(contexts.map(c=>c.close()))}
});

test('TV choice controllers hide flags and highlight a locked pick until the TV reveal',async({browser,page})=>{
 const contexts=[];
 try{
  await page.route('**/online-config.json',route=>route.fulfill({json:{api:'http://127.0.0.1:8787'}}));
  await page.goto('/?tv=1');
  await page.getByRole('group',{name:'Number of flags'}).getByRole('button',{name:'5',exact:true}).click();
  await page.getByRole('button',{name:/Create TV room/}).click();
  const link=await page.getByRole('textbox',{name:'Invitation link'}).inputValue();
  const phones=[];
  for(const name of ['Choice Host','Choice Guest']){
   const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});contexts.push(ctx);
   const p=await ctx.newPage();await p.route('**/online-config.json',route=>route.fulfill({json:{api:'http://127.0.0.1:8787'}}));
   await p.goto(link);await p.locator('#online-name').fill(name);await p.getByRole('button',{name:'Join room'}).click();await expect(p.locator('.room-code')).toBeVisible();phones.push(p);
  }
  await Promise.all(phones.map(p=>p.getByRole('button',{name:'I’m ready!'}).click()));
  await phones[0].getByRole('button',{name:'Start duel'}).click();
  await expect(page.locator('.tv-flag')).toBeVisible();
  for(const p of phones){await expect(p.locator('.flag-stage .flag')).toHaveCount(0);await expect(p.locator('.tv-controller-options .option')).toHaveCount(4)}
  const choice=phones[0].locator('.tv-controller-options .option').first();
  await choice.click();
  await expect(choice).toHaveClass(/controller-picked/);await expect(choice).toHaveAttribute('aria-pressed','true');await expect(choice).toBeDisabled();
  await expect(phones[0].getByRole('status')).toContainText('Answer locked in!');
  await expect(page.locator('.tv-scoreboard .tv-locked')).toHaveCount(1);
  await expect(page.locator('.tv-scoreboard .tv-correct, .tv-scoreboard .tv-wrong')).toHaveCount(0);
  await phones[1].locator('.tv-controller-options .option').first().click();
  await expect(page.locator('.tv-scoreboard .tv-correct, .tv-scoreboard .tv-wrong')).toHaveCount(2);
  await expect(phones[0].getByRole('status')).toContainText('Correct answer:');
  await expect(phones[0].locator('.timer-label')).toContainText('FLAG 2/5',{timeout:10000});
  await expect(phones[0].locator('.controller-picked')).toHaveCount(0);
  await expect(page.locator('.tv-scoreboard .tv-locked')).toHaveCount(0);
 }finally{await Promise.all(contexts.map(c=>c.close()))}
});
