const cache = new Map();
export function periodStart(period, now = Date.now()) {
  const day = new Date(now + 8 * 3600000);
  day.setUTCHours(0, 0, 0, 0);
  if (period === 'week') day.setUTCDate(day.getUTCDate() - (day.getUTCDay() + 6) % 7);
  if (period === 'month') day.setUTCDate(1);
  return day.getTime() - 8 * 3600000;
}

export async function readReleases(period) {
  if (!['today','week','month'].includes(period)) throw new Error('Invalid period');
  const since = periodStart(period);
  const key = period + since;
  const existing = cache.get(key);
  if (existing?.expires > Date.now()) return existing.result;
  const result = load(since).catch(error => { cache.delete(key); throw error; });
  if (cache.size > 12) cache.clear();
  cache.set(key, { result, expires: Date.now() + 15 * 60000 });
  return result;
}

async function load(since) {
  const until = Date.now();
  const url = new URL('https://play.clickhouse.com/');
  url.search = new URLSearchParams({
    user: 'play',
    query: `SELECT repo_name, release_tag_name AS tag, any(release_name) AS name,
        toUnixTimestamp(max(created_at)) AS published
      FROM github_events
      WHERE event_type='ReleaseEvent' AND action='published'
        AND created_at >= toDateTime(${Math.floor(since / 1000)})
        AND created_at < toDateTime(${Math.floor(until / 1000)})
        AND file_time >= toDateTime(${Math.floor(since / 1000) - 86400})
      GROUP BY repo_name, release_tag_name
      ORDER BY published DESC LIMIT 100 FORMAT JSON`
  });
  const response = await fetch(url, {signal: AbortSignal.timeout(25000)});
  if (!response.ok) throw new Error('Release archive unavailable');
  const {data} = await response.json();
  const items = data.filter(row => /^[a-z0-9-]{1,39}\/[\w.-]{1,100}$/i.test(row.repo_name) && row.tag)
    .map(row => ({repo:row.repo_name, tag:row.tag, name:row.name, published_at:new Date(Number(row.published)*1000).toISOString()}));
  return {items, from:new Date(since).toISOString(), until:new Date(until).toISOString(), generated_at:new Date().toISOString(), source:'GH Archive'};
}
