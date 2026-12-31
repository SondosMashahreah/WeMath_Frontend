import {defineConfig} from '@playwright/test';
import {resolve} from 'node:path';

export default defineConfig({
  testDir:'./e2e', workers:1, retries:0, timeout:90000,
  expect:{timeout:10000}, reporter:'list',
  use:{baseURL:'http://127.0.0.1:4178', locale:'ar', reducedMotion:'reduce',
       screenshot:'only-on-failure', trace:'retain-on-failure', serviceWorkers:'block'},
  projects:['chromium','firefox','webkit'].map(browserName=>({
    name:browserName, use:{browserName, launchOptions:
      browserName==='chromium' && process.env.QA_CHROMIUM ? {executablePath:process.env.QA_CHROMIUM} : {}}
  })),
  webServer:[
    {cwd:resolve(process.env.WEMATH_BACKEND || '../../WeMath_Backend'),
     command:'python -m scripts.qa_server', url:'http://127.0.0.1:8118/qa-ready', reuseExistingServer:false},
    {cwd:resolve('..'),command:'npm run dev -- --host 127.0.0.1 --port 4178 --strictPort',
     env:{VITE_API_BASE_URL:'http://127.0.0.1:8118'}, url:'http://127.0.0.1:4178',reuseExistingServer:false}
  ]
});
