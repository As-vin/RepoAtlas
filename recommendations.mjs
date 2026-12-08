import { readFile, writeFile, rename } from 'node:fs/promises';

const dailyFile = new URL('./public/data/recommendations.json', import.meta.url);
const day = 86400000;
export const beijingDay = time => new Date(+new Date(time) + 8 * 3600000).toISOString().slice(0, 10);

export async function refreshRecommendations() {
  const date = beijingDay(Date.now());
  const previous = await readFile(dailyFile, 'utf8').then(JSON.parse).catch(() => null);
  if (previous?.date === date && previous.basis === 'watch-events') return previous;
  const end = Date.parse(date + 'T00:00:00+08:00');
  const from = Math.floor((end - 7*day)/1000);
  const until = Math.floor(end/1000);
  const query = `SELECT repo_name, uniqExact(actor_login) AS stars
    FROM github_events WHERE event_type='WatchEvent' AND file_time >= toDateTime(${from})
    AND file_time < toDateTime(${until}) AND created_at >= toDateTime(${from})
    AND created_at < toDateTime(${until}) GROUP BY repo_name ORDER BY stars DESC, repo_name LIMIT 80 FORMAT JSONCompact`;
  const url = new URL('https://play.clickhouse.com/');
  url.search = new URLSearchParams({user:'play',query});
  const response = await fetch(url,{signal:AbortSignal.timeout(35000)});
  if (!response.ok) throw new Error('GH Archive HTTP '+response.status);
  const {data} = await response.json();
  const candidates=data.filter(([name])=>/^[a-z0-9-]+\/[\w.-]+$/i.test(name));
  if (candidates.length < 50) throw new Error('GH Archive 暂未返回足够记录');
  const headers = {Accept:'application/vnd.github+json'};
  if(process.env.GITHUB_TOKEN) headers.Authorization='Bearer '+process.env.GITHUB_TOKEN;
  const items=[];
  let limited = false;
  for(let offset=0;offset<candidates.length&&items.length<50;offset+=5) {
    const group=await Promise.all(candidates.slice(offset,offset+5).map(async ([full_name, stars7d])=>{
      let metadata={};
      if(!limited) {
        try {
          const result=await fetch('https://api.github.com/repos/'+full_name,{headers,signal:AbortSignal.timeout(6000)});
          if(result.status===404||result.status===451) return null;
          if(result.status===403||result.status===429) limited=true;
          if(result.ok) metadata=await result.json();
          if(metadata.private) return null;
        } catch {}
      }
      const {description,language,stargazers_count,forks_count,topics,default_branch}=metadata;
      return {full_name:metadata.full_name||full_name,description,language,stargazers_count,forks_count,
        topics,default_branch,owner_type:metadata.owner?.type,private:false,archived:metadata.archived,stars7d,reason:'近 7 日新增 '+stars7d.toLocaleString('zh-CN')+' Star'};
    }));
    items.push(...group.filter(Boolean));
  }
  if(items.length<50) throw new Error('可访问的推荐仓库不足 50 个');
  const result={date,basis:'watch-events',from:new Date(from*1000).toISOString(),until:new Date(end).toISOString(),items:items.slice(0,50)};
  const temporary=new URL(dailyFile.href+'.'+process.pid);
  await writeFile(temporary,JSON.stringify(result));
  await rename(temporary,dailyFile);
  return result;
}

