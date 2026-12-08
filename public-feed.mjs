import { DatabaseSync } from 'node:sqlite';
import { mkdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const directory = new URL('./.state/', import.meta.url);
await mkdir(directory, {recursive:true});
const database = new DatabaseSync(fileURLToPath(new URL('atlas.sqlite',directory)));
database.exec('CREATE TABLE IF NOT EXISTS catalog_batches (batch INTEGER PRIMARY KEY, payload TEXT NOT NULL)');
const read = database.prepare('SELECT payload FROM catalog_batches WHERE batch=?');
const write = database.prepare('INSERT OR REPLACE INTO catalog_batches VALUES (?,?)');
const pending = new Map();
const headers={Accept:'application/vnd.github+json'};
if(process.env.GITHUB_TOKEN)headers.Authorization='Bearer '+process.env.GITHUB_TOKEN;
async function githubDirectory(index) {
  const previous=index>0?await publicBatch(index-1):null;
  if(previous && previous.cursor==null)throw new Error('前一组游标暂不可用');
  let cursor=previous?.cursor||0;
  const items=[];
  for(let page=0;page<10;page++) {
    const response=await fetch('https://api.github.com/repositories?per_page=100&since='+cursor,{headers,signal:AbortSignal.timeout(10000)});
    if(!response.ok)throw new Error('GitHub HTTP '+response.status);
    const rows=await response.json();
    for(const repo of rows) {
      cursor=repo.id;
      if(!repo.private)items.push({...repo,private:false});
    }
    if(rows.length<100)break;
  }
  return {items,cursor,source:'directory'};
}

async function archivedBatch(index) {
  const endpoint = new URL('https://play.clickhouse.com/');
  const query = `SELECT full_name, description, language, stargazers_count, forks_count, topics
    FROM repos WHERE disabled=0 ORDER BY stargazers_count DESC, full_name ASC
    LIMIT 1 BY full_name LIMIT 1000 OFFSET ${index*1000} FORMAT JSON`;
  endpoint.search = new URLSearchParams({user:'play',query});
  const response = await fetch(endpoint,{signal:AbortSignal.timeout(22000)});
  if(!response.ok) throw new Error('仓库索引 HTTP '+response.status);
  const {data} = await response.json();
  return data.filter(repo=>/^[a-z0-9-]+\/[\w.-]+$/i.test(repo.full_name)).map(repo=>({...repo,private:false}));
}

export async function publicBatch(index) {
  const stored = read.get(index);
  if(stored) return JSON.parse(stored.payload);
  if(pending.has(index)) return pending.get(index);
  const job = (async()=>{
    try {
      let result;
      const previous=index>0?read.get(index-1):null;
      const prior=previous?JSON.parse(previous.payload):null;
      try {
        if(prior?.source==='directory')throw new Error('继续目录游标');
        const items=await archivedBatch(index);
        result={items,source:'archive',captured_at:new Date().toISOString()};
      } catch {
        if(prior?.source==='archive')throw new Error('当前索引服务不可用，请稍后重试。');
        result=await githubDirectory(index);
      }
      write.run(index,JSON.stringify(result));
      return result;
    } catch(error) {
      if(index!==0) throw error;
      const snapshot=JSON.parse(await readFile(new URL('./public/data/catalog.json',import.meta.url),'utf8'));
      return {items:snapshot.items,source:'snapshot'};
    }
  })().finally(()=>pending.delete(index));
  pending.set(index,job);
  return job;
}

