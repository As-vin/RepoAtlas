import {readFile, writeFile, rename} from 'node:fs/promises';
import {beijingDay} from './recommendations.mjs';

const file = new URL('./public/data/catalog.json', import.meta.url);
const headers = {Accept: 'application/vnd.github+json'};
if (process.env.GITHUB_TOKEN) headers.Authorization = 'Bearer ' + process.env.GITHUB_TOKEN;

async function search(q, options) {
  const url = new URL('https://api.github.com/search/repositories');
  url.search = new URLSearchParams({q, ...options});
  const response = await fetch(url, {headers, signal: AbortSignal.timeout(20000)});
  if (!response.ok) throw new Error('GitHub 搜索 HTTP ' + response.status);
  return response.json();
}

let pending;
export function syncCatalog(force = false) {
  if (pending) return pending;
  pending = updateCatalog(force).finally(() => { pending = null; });
  return pending;
}

async function updateCatalog(force) {
  const now = new Date();
  const day = beijingDay(now);
  const previous = await readFile(file, 'utf8').then(JSON.parse).catch(() => null);
  if (!force && previous?.day === day && previous.created != null) return previous;
  const midnight = Date.parse(day + 'T00:00:00+08:00');
  const iso = time => new Date(time).toISOString().replace('.000', '');
  const created = 'created:' + iso(midnight - 86400000) + '..' + iso(midnight - 1000);
  const query = 'is:public fork:true';
  const daily = previous?.day === day && previous.created != null
    ? {total_count: previous.created}
    : await search(query + ' ' + created, {per_page: 1}).catch(() => null);
  const first = await search(query, {sort: 'stars', per_page: 100, page: 1});
  const requests = [];
  for (let page = 2; page <= Math.min(10, Math.ceil(first.total_count / 100)); page++) {
    requests.push(search(query, {sort: 'stars', per_page: 100, page}));
  }
  const pages = await Promise.allSettled(requests);
  const items = new Map();
  for (const repo of [first, ...pages.flatMap(page => page.status === 'fulfilled' ? [page.value] : [])].flatMap(page => page.items)) {
    if (!repo.private) {
      const {full_name, description, language, stargazers_count, forks_count, topics, private: isPrivate} = repo;
      items.set(full_name.toLowerCase(), {full_name, description, language, stargazers_count, forks_count, topics, private: isPrivate});
    }
  }
  for (const repo of previous?.items ?? []) {
    if (items.size >= 1000) break;
    if (!items.has(repo.full_name.toLowerCase())) items.set(repo.full_name.toLowerCase(), repo);
  }
  const snapshot = {day, total: first.total_count,
    created: daily?.total_count ?? null,
    items: [...items.values()].sort((a,b)=>b.stargazers_count-a.stargazers_count)};
  const temporary = new URL(file.href + '.tmp');
  await writeFile(temporary, JSON.stringify(snapshot));
  await rename(temporary, file);
  return snapshot;
}
