const cache = new Map();
const day = 86400000;

export function readTrends(repo) {
  const key = repo.toLowerCase();
  const existing = cache.get(key);
  if (existing && existing.expires > Date.now()) return existing.result;
  const result = load(repo).catch(error => {
    cache.delete(key);
    throw error;
  });
  if (cache.size >= 120) cache.delete(cache.keys().next().value);
  cache.set(key, {result, expires: Date.now() + 3600000});
  return result;
}

async function load(repo) {
  const offset = 8 * 3600000;
  const until = Math.floor((Date.now() + offset) / day) * day - offset;
  const since = until - 90 * day;
  const url = new URL('https://play.clickhouse.com/');
  url.search = new URLSearchParams({
    user: 'play',
    query: `SELECT toString(toDate(created_at, 'Asia/Shanghai')) AS date,
        countIf(event_type='WatchEvent') AS stars,
        countIf(event_type='ReleaseEvent' AND action='published') AS releases,
        uniqExactIf(actor_login,event_type='PushEvent' OR (event_type='PullRequestEvent' AND action='opened')) AS contributors
      FROM github_events
      WHERE repo_name={repo:String}
        AND event_type IN ('WatchEvent','ReleaseEvent','PushEvent','PullRequestEvent')
        AND created_at >= toDateTime(${since/1000}) AND created_at < toDateTime(${until/1000})
        AND file_time >= toDateTime(${since/1000}) AND file_time < toDateTime(${until/1000})
      GROUP BY date ORDER BY date FORMAT JSON`,
    param_repo: repo
  });
  const response = await fetch(url, {signal:AbortSignal.timeout(22000)});
  if (!response.ok) throw new Error('GH Archive HTTP ' + response.status);
  const {data} = await response.json();
  const days = new Map(data.map(item => [item.date,item]));
  const rows = [];
  for(let time=since;time<until;time+=day) {
    const date=new Date(time+offset).toISOString().slice(0,10);
    const values=days.get(date);
    rows.push({date,stars:Number(values?.stars||0),releases:Number(values?.releases||0),contributors:Number(values?.contributors||0)});
  }
  return {rows};
}
