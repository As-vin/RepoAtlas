import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const directory = fileURLToPath(new URL('./public/data/', import.meta.url));
const target = path.join(directory, 'ranking.json');
const fields = ['full_name', 'description', 'language', 'subscribers_count', 'stargazers_count', 'forks_count', 'topics', 'updated_at', 'created_at'];
const headers = { 'User-Agent': 'RepoAtlas-index', Accept: 'application/vnd.github+json' };
if (process.env.GITHUB_TOKEN) headers.Authorization = 'Bearer ' + process.env.GITHUB_TOKEN;

async function json(url, options = {}) {
  const response = await fetch(url, { signal: AbortSignal.timeout(45000), ...options });
  if (!response.ok) throw new Error('HTTP ' + response.status + ' ' + new URL(url).hostname);
  return response.json();
}

export async function refresh() {
  await mkdir(directory, { recursive: true });
  const old = await readFile(target, 'utf8').then(JSON.parse).catch(() => null);
  const query = 'SELECT ' + fields.join(',') + ' FROM repos WHERE disabled=0 ORDER BY subscribers_count DESC, updated_at DESC LIMIT 1 BY full_name LIMIT 250 FORMAT JSON';
  const index = new URL('https://play.clickhouse.com/');
  index.search = new URLSearchParams({ user: 'play', query });
  const archive = await json(index).catch(error => {
    if (!old) throw error;
    return { data: [] };
  });
  const candidates = new Map(archive.data.map(repo => [repo.full_name, repo]));
  for (const repo of old?.items || []) candidates.set(repo.full_name, repo);
  let searchPages = 0;
  for (let page = 1; page <= (process.env.GITHUB_TOKEN ? 10 : 2); page++) {
    try {
      const result = await json('https://api.github.com/search/repositories?q=stars:>10000&sort=stars&order=desc&per_page=100&page=' + page, { headers });
      for (const repo of result.items) if (!candidates.has(repo.full_name)) candidates.set(repo.full_name, repo);
      searchPages++;
    } catch { break; }
  }
  const queue = [...candidates.values()];
  const items = [];
  let verified = 0;
  let limited = false;
  async function worker() {
    for (;;) {
      const candidate = queue.shift();
      if (!candidate) break;
      let repo = candidate;
      if (!limited) {
        try {
          repo = await json('https://api.github.com/repos/' + candidate.full_name, { headers });
          verified++;
          repo.observed_at = new Date().toISOString();
        } catch (error) {
          if (/HTTP (404|451|410)/.test(error.message)) continue;
          if (/HTTP (403|429)/.test(error.message)) limited = true;
        }
      }
      if (Number.isFinite(repo.subscribers_count)) items.push(Object.fromEntries([...fields, 'observed_at'].map(key => [key, repo[key]])));
    }
  }
  await Promise.all(Array.from({ length: 5 }, worker));
  const sorted = [...new Map(items.map(repo => [repo.full_name.toLowerCase(), repo])).values()].sort((first, second) => second.subscribers_count - first.subscribers_count);
  if (sorted.length < 100 || (old && !verified)) throw new Error('数据源暂不可用，保留上次榜单');
  const snapshot = { generated_at: new Date().toISOString(), candidates: candidates.size, verified, searchPages, items: sorted.slice(0, 100) };
  const temporary = target + '.' + process.pid;
  await writeFile(temporary, JSON.stringify(snapshot));
  await rename(temporary, target);
  console.log('Indexed', candidates.size, 'candidates;', verified, 'live updates');
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await refresh();
}
