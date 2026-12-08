import http from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { refresh } from './refresh.mjs';
import { beijingDay, refreshRecommendations } from './recommendations.mjs';
import { syncCatalog } from './catalog.mjs';
import { publicBatch } from './public-feed.mjs';
import { readTrends } from './trends.mjs';
import { readReleases } from './releases.mjs';
import { exploreDates, getExploreDay, getExploreUpdates, refreshExploreUpdates } from './explore-updates.mjs';

const root = fileURLToPath(new URL('./public/', import.meta.url));
await mkdir(new URL('./.state/', import.meta.url), { recursive: true });
const database = new DatabaseSync(fileURLToPath(new URL('./.state/atlas.sqlite', import.meta.url)));
database.exec('CREATE TABLE IF NOT EXISTS visits (repo TEXT PRIMARY KEY, total INTEGER NOT NULL)');
const increment = database.prepare('INSERT INTO visits VALUES (?,1) ON CONFLICT(repo) DO UPDATE SET total=total+1');
const mime = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg' };
const service = http.createServer(async (request, response) => {
  try {
    const url = new URL(request.url, 'http://localhost');
    if(url.pathname==='/api/avatar'&&request.method==='GET') {
      const login=url.searchParams.get('login')||'';
      if(!/^[a-z0-9-]{1,39}$/i.test(login))return response.writeHead(400).end();
      const avatarFile=new URL('./.state/avatar-'+login.toLowerCase()+'.png',import.meta.url);
      try {
        let bytes=await readFile(avatarFile).catch(()=>null);
        if(!bytes) {
          let remote;
          for(const address of ['https://avatars.githubusercontent.com/'+encodeURIComponent(login)+'?s=256','https://github.com/'+encodeURIComponent(login)+'.png?size=256']) {
            try {
              const result=await fetch(address,{signal:AbortSignal.timeout(8000)});
              if(result.ok&&result.headers.get('content-type')?.startsWith('image/')){remote=result;break;}
            }catch {}
          }
          if(!remote)return response.writeHead(502).end();
          bytes=Buffer.from(await remote.arrayBuffer());
          const {writeFile}=await import('node:fs/promises');
          await writeFile(avatarFile,bytes);
        }
        response.writeHead(200,{'Content-Type':'image/png','Cache-Control':'public, max-age=86400'});
        return response.end(bytes);
      }catch {return response.writeHead(502).end();}
    }
    if (url.pathname === '/api/explore-updates' && request.method === 'GET') {
      const date=url.searchParams.get('date');
      if(date!==null&&!/^\d{4}-\d{2}-\d{2}$/.test(date))return response.writeHead(400).end();
      const data=date ? await getExploreDay(date) : await getExploreUpdates();
      if(!data)return response.writeHead(404).end();
      response.writeHead(200, {'Content-Type':'application/json', 'Cache-Control':'no-store'});
      return response.end(JSON.stringify(date?data:{...data,dates:await exploreDates()}));
    }
    if (url.pathname === '/api/releases' && request.method === 'GET') {
      const period = url.searchParams.get('period') || 'today';
      if (!['today','week','month'].includes(period)) return response.writeHead(400).end();
      try {
        const data = await readReleases(period);
        response.writeHead(200, {'Content-Type':'application/json', 'Cache-Control':'public, max-age=900'});
        response.end(JSON.stringify(data));
      } catch {
        response.writeHead(503, {'Content-Type':'application/json'}).end(JSON.stringify({message:'发布动态暂时无法读取，请稍后重试。'}));
      }
      return;
    }
    if (url.pathname === '/api/trends' && request.method === 'GET') {
      const repo = url.searchParams.get('repo') || '';
      if (!/^[a-z0-9-]{1,39}\/[\w.-]{1,100}$/i.test(repo)) return response.writeHead(400).end();
      try {
        const result = await readTrends(repo);
        response.writeHead(200, {'Content-Type':'application/json','Cache-Control':'public, max-age=900'});
        response.end(JSON.stringify(result));
      } catch {
        response.writeHead(503).end();
      }
      return;
    }
    if (url.pathname === '/api/public-feed' && request.method === 'GET') {
      const index = Number(url.searchParams.get('batch'));
      if (!Number.isSafeInteger(index) || index < 0) return response.writeHead(400).end();
      try {
        const data = await publicBatch(index);
        response.writeHead(200, {'Content-Type':'application/json'});
        response.end(JSON.stringify(data));
      } catch {
        response.writeHead(503).end();
      }
      return;
    }
    if (url.pathname === '/api/catalog' && ['GET','POST'].includes(request.method)) {
      if (request.headers['sec-fetch-site'] === 'cross-site') return response.writeHead(403).end();
      try {
        const catalog = await syncCatalog(request.method === 'POST');
        response.writeHead(200, {'Content-Type': 'application/json', 'Cache-Control':'no-store'});
        response.end(JSON.stringify(catalog));
      } catch {
        response.writeHead(503).end();
      }
      return;
    }
    if (url.pathname === '/api/visits') {
      const repo = url.searchParams.get('repo') || '';
      if (request.method === 'POST') {
        if (!/^[a-z0-9-]+\/[a-z0-9_.-]+$/i.test(repo) || request.headers['sec-fetch-site'] === 'cross-site') {
          response.writeHead(400).end();
          return;
        }
        increment.run(repo.toLowerCase());
      }
      response.setHeader('Content-Type', 'application/json');
      response.setHeader('Cache-Control', 'no-store');
      response.end(JSON.stringify(Object.fromEntries(database.prepare('SELECT repo,total FROM visits').all().map(row => [row.repo,row.total]))));
      return;
    }
    if (url.pathname === '/data/ranking.json') await rankingUpdate;
    if (url.pathname === '/data/recommendations.json') await recommendationUpdate;
    const file = path.resolve(root, '.' + decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname));
    if (!file.startsWith(path.resolve(root) + path.sep)) throw new Error('Invalid path');
    const body = await readFile(file);
    response.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' });
    response.end(body);
  } catch { response.writeHead(404).end('Not found'); }
});
const portArg = process.argv.indexOf('--port');
const port = Number(portArg >= 0 ? process.argv[portArg+1] : process.env.PORT || 5173);
service.listen(port, process.env.HOST || '127.0.0.1', () => console.log('RepoAtlas http://localhost:' + port));
const day = 86400000;
let retry;
let recommendationRetry;
let rankingUpdate;
let recommendationUpdate;
async function updateRecommendations() {
  clearTimeout(recommendationRetry);
  try {
    const feed=await refreshRecommendations();
    await refreshExploreUpdates(feed);
  } catch (error) {
    console.error('Recommendations:', error.message);
    recommendationRetry = setTimeout(updateRecommendations, 30 * 60000);
  }
}
async function update() {
  clearTimeout(retry);
  try { await refresh(); } catch (error) {
    console.error(error.message);
    retry = setTimeout(update, 30 * 60000);
  }
}
function schedule() {
  setTimeout(() => {
    schedule();
    void syncCatalog().catch(error => console.error('Catalog:',error.message));
    recommendationUpdate = updateRecommendations();
    rankingUpdate = update();
  }, day - (Date.now() + 8 * 3600000) % day);
}
schedule();
const snapshot = await readFile(path.join(root, 'data/ranking.json'), 'utf8').then(JSON.parse).catch(() => null);
if (!snapshot || beijingDay(snapshot.generated_at) !== beijingDay(Date.now())) rankingUpdate = update();
recommendationUpdate = updateRecommendations();
void syncCatalog().catch(error => console.error('Catalog:',error.message));
