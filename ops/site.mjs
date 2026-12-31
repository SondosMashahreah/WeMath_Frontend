import {writeFileSync,readFileSync} from 'node:fs';
const {WM_ENV, VITE_API_BASE_URL, WM_EXPECTED_API_HOST, RENDER_GIT_COMMIT, GITHUB_SHA}=process.env;
const revision=RENDER_GIT_COMMIT || GITHUB_SHA;
if (!['production','staging'].includes(WM_ENV) || !/^[a-f0-9]{40}$/.test(revision||'')) throw Error('Missing release identity');
if(process.env.RENDER_GIT_BRANCH && process.env.RENDER_GIT_BRANCH!==(WM_ENV==="production"?"main":"staging")) throw Error("Unexpected Git branch");
const api=new URL(VITE_API_BASE_URL);
if(api.protocol!=='https:' || api.origin!==VITE_API_BASE_URL || api.hostname!==WM_EXPECTED_API_HOST ||
    (WM_ENV==='staging' && api.hostname==='wemath-backend.onrender.com')) throw Error('Unexpected API origin');
for(const key of Object.keys(process.env)){
  if(/^VITE_(ALQUDS|MUSEUM|PARP|STEAM)_URL$/.test(key) && new URL(process.env[key]).protocol==='https:') continue;
  if(key.startsWith('VITE_') && key!=='VITE_API_BASE_URL') throw Error('Unexpected VITE_ variable. Review client configuration.');
}
if(process.argv[2]==='stamp'){
  if(!readFileSync('dist/index.html','utf8').includes('id="root"')) throw Error('Missing app root');
  writeFileSync('dist/wm-release.json',JSON.stringify({revision}));
}
