import {test,expect} from '@playwright/test';
test('installable app has valid manifest, PNG icons and installation control',async({page})=>{
 await page.goto('/');
 const href=await page.locator('link[rel=manifest]').getAttribute('href');
 const manifestResponse=await page.request.get(new URL(href!,page.url()).href);
 expect(manifestResponse.ok()).toBe(true);
 const manifest=await manifestResponse.json();
 expect(manifest.name).toBe('Guess the Flag');expect(manifest.display).toBe('standalone');
 expect(new URL(manifest.start_url,manifestResponse.url()).href).toBe(new URL('./',page.url()).href);
 for(const icon of manifest.icons){
  const res=await page.request.get(new URL(icon.src,manifestResponse.url()).href);
  expect(res.ok()).toBe(true);const bytes=await res.body();
  expect(bytes.subarray(0,8).toString('hex')).toBe('89504e470d0a1a0a');
  const [w,h]=icon.sizes.split('x').map(Number);expect(bytes.readUInt32BE(16)).toBe(w);expect(bytes.readUInt32BE(20)).toBe(h);
 }
 await expect(page.getByRole('button',{name:/Install app/})).toBeVisible();
});
