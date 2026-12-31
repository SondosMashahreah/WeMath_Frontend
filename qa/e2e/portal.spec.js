import {test,expect} from '@playwright/test';
import {AxeBuilder} from '@axe-core/playwright';
import {randomUUID} from 'node:crypto';

test.beforeEach(async ({context})=>{
  await context.route('**/*',route=>{
    const dest=new URL(route.request().url());
    return ['http://127.0.0.1:4178','http://127.0.0.1:8118'].includes(dest.origin)
      ? route.continue() : route.abort();
  });
});

for(const [width,height] of [[390,844],[768,1024],[1366,768],[1440,900],[1920,1080]]){
  test('student login RTL and keyboard '+width,async({page})=>{
    await page.setViewportSize({width,height});
    await page.goto('/student/curriculum');
    const dialog=page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveCSS('direction','rtl');
    await expect(page).toHaveURL(/student\/login\?next=/);
    await page.evaluate(()=>document.fonts.ready);
    const box=await dialog.boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(-1);
    expect(box.x+box.width).toBeLessThanOrEqual(width+1);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
    await dialog.locator('form.student-access-form button[type=submit]').click();
    const user=dialog.locator('[name=username]');
    await expect(user).toBeFocused();
    await expect(user).toHaveAttribute('aria-invalid','true');
    await page.keyboard.press('Tab');
    await expect(dialog.locator('#account-password')).toBeFocused();
    if(width===390 || width===1440){
      const result=await new AxeBuilder({page}).include('dialog[open]').analyze();
      const findings=result.violations.map(v=>[v.id,v.impact,v.nodes.map(n=>n.target)]);
      await test.info().attach('axe.json',{body:JSON.stringify(findings),contentType:'application/json'});
      expect(findings.filter(([,impact])=>['critical','serious'].includes(impact))).toEqual([]);
    }
  });
}

test('student registers, opens a protected lesson and restores session',async({page})=>{
  const path='/student/books/qa-book/units/qa-unit/lessons/qa-lesson';
  await page.goto(path);
  const dialog=page.getByRole('dialog');
  await dialog.getByRole('button',{name:'إنشاء حساب',exact:true}).click();
  await dialog.locator('[name=full_name]').fill('طالب الاختبار');
  await dialog.locator('[name=username]').fill('qa'+randomUUID().slice(0,12));
  await dialog.locator('#account-password').fill('Sample-Only-458!');
  await dialog.locator('[name=grade]').selectOption('1');
  const response=page.waitForResponse(r=>r.url().endsWith('/api/auth/register')&&r.request().method()==='POST');
  await dialog.locator('form.student-access-form button[type=submit]').click();
  expect((await response).status()).toBe(201);
  await expect(page).toHaveURL('http://127.0.0.1:4178'+path);
  await expect(page.getByText('درس المثلث',{exact:false}).first()).toBeVisible();
  const restore=page.waitForResponse(r=>r.url().endsWith('/api/auth/me')&&r.request().method()==='GET');
  await page.reload();
  expect((await restore).status()).toBe(200);
  await expect(page.getByText('درس المثلث',{exact:false}).first()).toBeVisible();
});
