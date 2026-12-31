import {test,expect} from '@playwright/test';

const path='/admin/content/new?workspace=1&module=assistant';
const title='.wm-basics input';
test.beforeEach(async({page})=>{
  await page.addInitScript(()=>sessionStorage.setItem('wemath.cms.session.v1','isolated-test'));
  await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.origin==='http://127.0.0.1:4178')return route.continue();
    if(url.origin!=='http://127.0.0.1:8118')return route.abort();
    const json=url.pathname==='/api/cms/me' ?
      {id:1,is_admin:true,name:'اختبار',modules:{assistant:{label:'دليل المساعد',categories:{}}},
       workspaces:[{id:1,name:'لوحة',modules:['assistant'],active:true}]} :
      url.pathname==='/api/curriculum/catalog'?{books:[]}:[];
    return route.fulfill({json});
  });
});

test('offline draft and ambiguous create keep the same identity',async({page})=>{
  const attempts=[];
  await page.route('**/api/cms/content',route=>{
    if(route.request().method()!=='POST')return route.fallback();
    attempts.push(route.request().postDataJSON());
    return attempts.length===1 ? route.abort() : route.fulfill({status:409,json:{}});
  });
  await page.goto(path);
  await expect(page.locator(title)).toBeVisible();
  await page.evaluate(()=>window.dispatchEvent(new Event('offline')));
  await page.locator(title).fill('نسخة غير متزامنة');
  await expect(page.getByText(/انقطع الاتصال/).first()).toBeVisible();
  await expect(page.locator('form.cms-editor button[type=submit],form.cms-editor button.cms-primary').last()).toBeDisabled();
  expect(attempts).toHaveLength(0);
  await page.evaluate(()=>window.dispatchEvent(new Event('online')));
  await expect(page.getByText(/تعذّر الاتصال بالمنصة/).first()).toBeVisible();
  await page.reload();
  await page.getByRole('button',{name:'استعادة التعديلات',exact:true}).click();
  await expect(page.locator(title)).toHaveValue('نسخة غير متزامنة');
  await expect(page.getByText(/تغيّرت النسخة المحفوظة/)).toBeVisible();
  expect(attempts).toHaveLength(2);
  expect(attempts[0].create_key).toBeTruthy();
  expect(attempts[1].create_key).toBe(attempts[0].create_key);
  await expect(page.getByText('تنزيل نسخة نصية من التعديلات')).toBeVisible();
});

test('missing material offers a way back',async({page})=>{
  await page.route('**/api/cms/content/999',route=>route.fulfill({status:404,json:{}}));
  await page.goto('/admin/content/999');
  await expect(page.getByText(/العنصر المطلوب غير متاح/)).toBeVisible();
  await expect(page.getByRole('link',{name:'العودة إلى لوحة الإدارة'})).toBeVisible();
});
