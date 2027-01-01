import {test, expect} from '@playwright/test';
import {randomUUID} from 'node:crypto';

test('privacy, export and withdrawal without a guardian', async({page,request})=>{
  const password='Sample-Only-458!';
  const r=await request.post('http://127.0.0.1:8118/api/auth/register',{data:{
    username:'qa'+randomUUID().slice(0,12),full_name:'طالب الاختبار',role:'student',grade:1,password
  }});
  expect(r.status()).toBe(201);
  const {access_token:token}=await r.json();
  await page.addInitScript(value=>sessionStorage.setItem('wemath.session.v1',value),token);
  await page.goto('/privacy');
  await expect(page.getByText('تنزيل بياناتي')).toBeVisible();
  for (const [width,height] of [[390,844],[768,1024],[1366,768],[1440,900],[1920,1080]]){
    await page.setViewportSize({width,height});
    expect(await page.locator('.wm-policy').evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
  }
  await page.getByText('تنزيل بياناتي').click();
  await page.locator('input[type=password]').fill(password);
  const file=page.waitForEvent('download');
  await page.getByText('تنزيل ملف JSON').click();
  expect((await file).suggestedFilename()).toBe('WeMath-data.json');
  await page.getByText('طلب حذف الحساب',{exact:true}).click();
  await page.locator('input[type=password]').fill(password);
  await page.getByText('إرسال الطلب للإدارة').click();
  await expect(page.getByText('إلغاء طلب الحذف')).toBeVisible();
  await page.reload();
  await page.getByText('إلغاء طلب الحذف').click();
  await expect(page.getByText('ألغيت طلب الحذف.')).toBeVisible();
  await page.getByText('شروط الاستخدام').click();
  await page.getByText('English').click();
  await expect(page.getByRole('heading',{name:'Terms of use'})).toBeVisible();
});
