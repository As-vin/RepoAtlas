import { readFile, writeFile, rename, mkdir, readdir } from 'node:fs/promises';
import { topics, collections } from './public/explore-data.js';
import { beijingDay } from './recommendations.mjs';

const file = new URL('./.state/explore-updates.json', import.meta.url);
const history = new URL('./.state/explore-history/', import.meta.url);
const datePattern = /^\d{4}-\d{2}-\d{2}$/;

export async function exploreDates() {
  const latest = await getExploreUpdates();
  const files = await readdir(history).catch(error => {
    if (error.code !== 'ENOENT') throw error;
    return [];
  });
  const dates = files.filter(name => name.endsWith('.json')).map(name => name.slice(0,-5));
  if (latest.date) dates.push(latest.date);
  return [...new Set(dates.filter(date => datePattern.test(date)))].sort().reverse();
}

export async function getExploreDay(date) {
  if (!datePattern.test(date)) return null;
  const snapshot = await readFile(new URL(date+'.json',history),'utf8').then(JSON.parse).catch(error => {
    if (error.code !== 'ENOENT') throw error;
    return null;
  });
  if (snapshot) return snapshot;
  const latest = await getExploreUpdates();
  return latest.date === date ? latest : null;
}

async function archive(snapshot) {
  if (!datePattern.test(snapshot.date)) return;
  await mkdir(history,{recursive:true});
  await writeFile(new URL(snapshot.date+'.json',history),JSON.stringify(snapshot),{flag:'wx'}).catch(error => {
    if (error.code !== 'EEXIST') throw error;
  });
}
const keys = {
  nas:['nas','photo-management','media-server','file-sync'],
  knowledge:['knowledge-base','note-taking','bookmark-manager'],
  ai:['local-llm','llm-inference','rag'],
  website:['static-site-generator','portfolio'],
  team:['kanban','team-chat','project-management'],
  devops:['uptime-monitoring','observability','container-logs'],
  creative:['digital-painting','3d-modeling','audio-editor'],
  privacy:['password-manager','rss-reader','file-sync'],
  'ai-video':['text-to-video','image-to-video','video-generation'],
  'video-editing':['video-editing','video-editor','subtitles'],
  'prompt-engineering':['prompt-engineering','prompt-management'],
  agents:['ai-agents','agent-framework','multi-agent'],
  skills:['agent-skills','claude-skills','codex-skills'],
  software:['desktop-app','screenshot','ebook-reader'],
  utilities:['api-client','diff-tool','json-parser'],
  'data-workflows':['data-cleaning','data-analysis','data-visualization'],
  'reading-room':['rss-reader','read-it-later','ebook-reader'],
  notes:['note-taking','markdown-editor'], cli:['cli-tool','terminal-tools'],
  design:['design-tools','prototyping','icon-library'],
  'local-ai':['local-llm','llm-inference'],
  learning:['learning-resources','programming-exercises'],
  selfhost:['self-hosted'], 'desktop-productivity':['application-launcher','clipboard-manager','desktop-automation'],
  'open-maps':['gis','web-mapping','geospatial']
};

export async function getExploreUpdates() {
  return readFile(file,'utf8').then(JSON.parse).catch(error=>{
    if(error.code!=='ENOENT')throw error;
    return {topics:{},collections:{},featured:''};
  });
}

export async function refreshExploreUpdates(feed, now=Date.now()) {
  const date=beijingDay(now);
  const previous=await getExploreUpdates();
  await archive(previous);
  if(previous.date===date)return previous;
  if(feed?.date!==date||feed.basis!=='watch-events')throw new Error('Daily recommendation data is not ready');
  const candidates=feed.items.filter(repo=>repo.private===false&&!repo.archived&&
    /^[a-z0-9-]+\/[\w.-]+$/i.test(repo.full_name)&&!repo.full_name.split('/').some(part=>part==='.'||part==='..')&&
    typeof repo.description==='string'&&repo.description.trim()&&Array.isArray(repo.topics))
    .sort((a,b)=>b.stars7d-a.stars7d);
  if(!candidates.length)throw new Error('Recommendation metadata is unavailable');
  const result={date,topics:{},collections:{},featured:collections[Math.floor(Date.parse(date)/86400000)%collections.length].id};
  for(const [section,groups] of [['topics',topics],['collections',collections]]) {
    for(const group of groups) {
      const aliases=keys[group.id]||[];
      const retained=previous[section]?.[group.id]||[];
      const curated=group.items||group.groups.flatMap(([,items])=>items);
      const known=new Set([...curated,...retained].map(repo=>repo.name.toLowerCase()));
      const additions=[];
      for(const repo of candidates) {
        const tag=aliases.find(key=>repo.topics.includes(key));
        if(!tag||known.has(repo.full_name.toLowerCase()))continue;
        known.add(repo.full_name.toLowerCase());
        additions.push({name:repo.full_name,added:date,note:'GitHub 主题：'+tag+'。仓库简介：'+repo.description.trim().slice(0,300)});
        if(additions.length===3)break;
      }
      if(additions.length||retained.length)result[section][group.id]=[...additions,...retained].slice(0,21);
    }
  }
  const temporary=new URL(file.href+'.'+process.pid);
  await writeFile(temporary,JSON.stringify(result));
  await rename(temporary,file);
  await archive(result);
  return result;
}
