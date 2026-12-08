import {cp,mkdir,readFile,writeFile,readdir} from 'node:fs/promises';
import {getExploreUpdates,exploreDates,getExploreDay,refreshExploreUpdates} from './explore-updates.mjs';
import {readReleases} from './releases.mjs';
import {refreshRecommendations} from './recommendations.mjs';
import {refresh} from './refresh.mjs';
import {syncCatalog} from './catalog.mjs';

await mkdir('.state',{recursive:true});
if(process.env.PAGES_REFRESH==='1') {
  for(const task of [async()=>refreshExploreUpdates(await refreshRecommendations()),refresh,()=>syncCatalog()]) {
    try {await task();}catch(error){console.error('Keeping previous snapshot:',error.message);}
  }
}
await mkdir('dist',{recursive:true});
await cp('public','dist',{recursive:true});
await mkdir('dist/images/avatars',{recursive:true});
const avatarNames=new Set(['As-vin']);
for(const file of ['catalog.json','ranking.json','recommendations.json']) {
  try {
    const snapshot=JSON.parse(await readFile('public/data/'+file,'utf8'));
    for(const repo of snapshot.items||[])if(repo.full_name)avatarNames.add(repo.full_name.split('/')[0]);
  }catch {}
}
try {
  const response=await fetch('https://api.github.com/search/users?q=followers:>1000+type:user&sort=followers&per_page=100',{signal:AbortSignal.timeout(8000)});
  if(response.ok)for(const user of (await response.json()).items||[])avatarNames.add(user.login);
}catch {}
const names=[...avatarNames].filter(name=>/^[a-z0-9-]{1,39}$/i.test(name)).slice(0,300);
for(let offset=0;offset<names.length;offset+=10) {
  await Promise.all(names.slice(offset,offset+10).map(async login=>{
    try {
      const response=await fetch('https://avatars.githubusercontent.com/'+login+'?s=256',{signal:AbortSignal.timeout(6000)});
      if(response.ok&&response.headers.get('content-type')?.startsWith('image/'))await writeFile('dist/images/avatars/'+login.toLowerCase()+'.png',Buffer.from(await response.arrayBuffer()));
    }catch {}
  }));
}
await mkdir('dist/data/history',{recursive:true});
await mkdir('dist/data/releases',{recursive:true});
const dates=await exploreDates();
await writeFile('dist/data/explore-updates.json',JSON.stringify({...await getExploreUpdates(),dates}));
for(const date of dates)await writeFile('dist/data/history/'+date+'.json',JSON.stringify(await getExploreDay(date)));
for(const period of ['today','week','month']) {
  try {await writeFile('dist/data/releases/'+period+'.json',JSON.stringify(await readReleases(period)));}
  catch(error){console.error('Release snapshot:',period,error.message);}
}
// Pages serves under /RepoAtlas/: only rewrite local HTML/CSS URLs.
for(const file of await readdir('dist')) {
  if(!/\.(html|css)$/.test(file))continue;
  let text=await readFile('dist/'+file,'utf8');
  text=text.replace(/(src|href)="\/(?!\/)/g,'$1="./').replace(/url\(["']?\/(?!\/)/g,'url("./');
  if(file==='index.html')text=text.replace('<head>','<head>\n<script src="./pages-runtime.js"></script>');
  await writeFile('dist/'+file,text);
}
await writeFile('dist/.nojekyll','');
