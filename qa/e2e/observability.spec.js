import {test,expect} from '@playwright/test';
for (const width of [390,1440]) {
  test('admin health panel and retry '+width, async({page})=>{
    await page.setViewportSize({width,height:900});
    await page.addInitScript(()=>sessionStorage.setItem('wemath.cms.session.v1','qa'));
    let denied=false;
    await page.route('http://127.0.0.1:8118/api/**', async route=>{
      const path=new URL(route.request().url()).pathname;
      if(route.request().method()==='OPTIONS') return route.fulfill({status:204,headers:{
        'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization,content-type'}});
      const headers={'Access-Control-Allow-Origin':'*'};
      if(path.endsWith('/observability')){
        return route.fulfill({headers,status:denied?403:200,json:{uptime_s:45,requests:10,
          alerts:['server'],recent:[{status:500,age_s:3,route:'/api/test',request_id:'a'.repeat(32)}]}});
      }
      return route.fulfill({headers,json:path.endsWith('/me')?
        {is_admin:true,workspaces:[],user:{full_name:'Test'}}:
        {content:{},roles:{},series:[],users:1,media_bytes:0}});
    });
    await page.goto('/admin');
    const panel=page.getByRole('region',{name:'صحة المنصة'});
    await expect(panel).toContainText('تكرار أخطاء الخادم');
    await panel.locator('summary').click();
    await expect(panel.locator('code')).toHaveText('a'.repeat(32));
    expect(await panel.evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThan(2);
    denied=true;
    await panel.getByRole('button').click();
    await expect(panel.getByRole('alert')).toBeVisible();
    denied=false;
    await panel.getByRole('button').click();
    await expect(panel).toContainText('تكرار أخطاء الخادم');
  });
}
